import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const { email, password, context, totpCode } = await request.json()

    // Find user
    const user = await db.user.findUnique({
      where: { email },
      include: {
        authEvents: {
          where: {
            timestamp: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
            }
          },
          orderBy: { timestamp: 'desc' },
          take: 50
        },
        devices: {
          where: { isTrusted: true }
        }
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    if (!user.isActive) {
      return NextResponse.json({ error: 'Account is inactive' }, { status: 401 })
    }

    // Verify password
    const passwordValid = await bcrypt.compare(password, user.password || '')
    if (!passwordValid) {
      // Log failed attempt
      await logAuthEvent(user.id, context, 'failure', 'password', [], 'Invalid password')
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    // Get adaptive authentication result
    const adaptiveAuthResponse = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/adaptive-auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: user.id,
        ...context
      })
    })

    const adaptiveResult = await adaptiveAuthResponse.json()

    // Check if MFA is required
    const mfaRequired = user.mfaEnabled || adaptiveResult.decision.factors.includes('totp')

    if (mfaRequired && !totpCode) {
      return NextResponse.json({
        requiresMFA: true,
        riskScore: adaptiveResult.riskScore,
        riskLevel: adaptiveResult.decision.status === 'blocked' ? 'critical' : 
                   adaptiveResult.riskScore >= 0.67 ? 'high' :
                   adaptiveResult.riskScore >= 0.33 ? 'medium' : 'low',
        message: 'Multi-factor authentication required'
      })
    }

    // Verify TOTP code if provided
    if (totpCode) {
      // In production, verify TOTP with proper library
      const totpValid = await verifyTOTP(user.totpSecret || '', totpCode)
      if (!totpValid) {
        await logAuthEvent(user.id, context, 'failure', 'mfa', ['password', 'totp'], 'Invalid MFA code')
        return NextResponse.json({ error: 'Invalid MFA code' }, { status: 401 })
      }
    }

    // Check if access should be blocked
    if (adaptiveResult.decision.status === 'blocked') {
      await logAuthEvent(user.id, context, 'blocked', 'adaptive', [], adaptiveResult.decision.reason)
      return NextResponse.json({ 
        error: 'Access blocked due to security concerns',
        reason: adaptiveResult.decision.reason,
        riskScore: adaptiveResult.riskScore,
        riskLevel: 'critical'
      }, { status: 403 })
    }

    // Create session
    const sessionToken = generateSessionToken()
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

    await db.userSession.create({
      data: {
        userId: user.id,
        sessionToken,
        startTime: new Date(),
        lastActivity: new Date(),
        ipAddress: context.ipAddress,
        deviceFingerprint: context.deviceFingerprint,
        riskLevel: adaptiveResult.riskScore >= 0.67 ? 'high' : adaptiveResult.riskScore >= 0.33 ? 'medium' : 'low'
      }
    })

    // Update user last login and risk score
    await db.user.update({
      where: { id: user.id },
      data: {
        lastLogin: new Date(),
        riskScore: adaptiveResult.riskScore
      }
    })

    // Log successful authentication
    await logAuthEvent(user.id, context, 'success', adaptiveResult.decision.method, adaptiveResult.decision.factors, adaptiveResult.decision.reason)

    // Remove sensitive data from user object
    const { password: _, totpSecret: __, ...safeUser } = user

    return NextResponse.json({
      success: 'Login successful',
      user: safeUser,
      sessionToken,
      riskScore: adaptiveResult.riskScore,
      riskLevel: adaptiveResult.riskScore >= 0.67 ? 'high' : adaptiveResult.riskScore >= 0.33 ? 'medium' : 'low',
      session: {
        token: sessionToken,
        expiresAt
      }
    })

  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

async function verifyTOTP(secret: string, token: string): Promise<boolean> {
  // In production, use a proper TOTP library like 'otplib'
  // For demo purposes, accept any 6-digit code
  return token.length === 6 && /^\d{6}$/.test(token)
}

function generateSessionToken(): string {
  return Buffer.from(Date.now().toString() + Math.random().toString(36)).toString('base64')
}

async function logAuthEvent(userId: string, context: any, status: string, method: string, factors: string[], reason?: string) {
  try {
    await db.authenticationEvent.create({
      data: {
        userId,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        deviceFingerprint: context.deviceFingerprint,
        location: context.location,
        riskScore: 0, // Will be updated by adaptive auth
        authMethod: method,
        status,
        factors: JSON.stringify(factors),
        reason
      }
    })
  } catch (error) {
    console.error('Failed to log auth event:', error)
  }
}