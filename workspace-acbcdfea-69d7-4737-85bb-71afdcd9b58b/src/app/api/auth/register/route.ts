import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const { name, email, password, department } = await request.json()

    // Validate input
    if (!name || !email || !password || !department) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 })
    }

    if (password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters long' }, { status: 400 })
    }

    // Check if user already exists
    const existingUser = await db.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json({ error: 'User with this email already exists' }, { status: 409 })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12)

    // Create user
    const user = await db.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        department,
        role: 'user',
        isActive: true,
        riskScore: 0.0,
        mfaEnabled: false
      }
    })

    // Log registration event
    await db.authenticationEvent.create({
      data: {
        userId: user.id,
        ipAddress: '127.0.0.1', // In production, get real IP
        userAgent: 'Registration System',
        riskScore: 0.0,
        authMethod: 'registration',
        status: 'success',
        factors: JSON.stringify(['registration']),
        reason: 'New user registration'
      }
    })

    // Create initial device record for the user
    await db.userDevice.create({
      data: {
        userId: user.id,
        deviceId: `device_${Date.now()}`,
        deviceName: 'Registration Device',
        deviceType: 'desktop',
        os: 'Unknown',
        isTrusted: false,
        complianceScore: 0.5
      }
    })

    return NextResponse.json({
      success: 'User registered successfully',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        department: user.department,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt
      }
    })

  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}