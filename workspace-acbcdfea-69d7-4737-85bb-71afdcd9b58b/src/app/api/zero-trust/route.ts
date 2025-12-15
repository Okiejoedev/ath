import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const { userId, resource, action, context } = await request.json()

    // Get user with current session and devices
    const user = await db.user.findUnique({
      where: { id: userId },
      include: {
        devices: true,
        sessions: {
          where: { isActive: true }
        }
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get applicable policies
    const policies = await db.accessPolicy.findMany({
      where: {
        isActive: true,
        targetResources: {
          has: resource
        }
      },
      orderBy: { priority: 'desc' }
    })

    // Evaluate zero-trust conditions
    const zeroTrustEvaluation = await evaluateZeroTrustConditions(user, resource, action, context)

    // Evaluate policies
    let decision = { allow: false, reason: 'No applicable policy found' }
    for (const policy of policies) {
      const policyResult = evaluatePolicy(policy, user, resource, action, context)
      if (policyResult.applicable) {
        decision = policyResult
        break // First matching policy wins (priority order)
      }
    }

    // Combine zero-trust evaluation with policy decision
    const finalDecision = combineDecisions(zeroTrustEvaluation, decision)

    // Log access request
    await db.accessRequest.create({
      data: {
        userId,
        resource,
        action,
        context: JSON.stringify(context),
        decision: finalDecision.allow ? 'allow' : 'deny',
        reason: finalDecision.reason,
        processedBy: 'zero-trust'
      }
    })

    return NextResponse.json({
      decision: finalDecision.allow ? 'allow' : 'deny',
      reason: finalDecision.reason,
      zeroTrustFactors: zeroTrustEvaluation.factors,
      policyApplied: decision.policyName
    })

  } catch (error) {
    console.error('Zero-trust access error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

async function evaluateZeroTrustConditions(user: any, resource: string, action: string, context: any) {
  const factors = {
    identityVerified: false,
    deviceCompliant: false,
    networkSecure: false,
    sessionValid: false,
    timeAppropriate: false,
    riskLevel: 'high'
  }

  // Identity verification - user must be authenticated
  factors.identityVerified = user.isActive && user.email.endsWith('@company.com')

  // Device compliance check
  const currentDevice = user.devices.find(device => 
    device.deviceId === context.deviceFingerprint
  )
  factors.deviceCompliant = currentDevice && currentDevice.complianceScore >= 0.8

  // Network security assessment
  const corporateNetwork = context.ipAddress?.startsWith('192.168.') || 
                         context.ipAddress?.startsWith('10.') ||
                         context.corporateNetwork
  factors.networkSecure = corporateNetwork || (context.vpnConnected && factors.deviceCompliant)

  // Session validation
  const activeSession = user.sessions.find(session => 
    session.deviceFingerprint === context.deviceFingerprint &&
    session.ipAddress === context.ipAddress
  )
  factors.sessionValid = activeSession && activeSession.isActive

  // Time-based access control
  const now = new Date()
  const businessHours = now.getHours() >= 9 && now.getHours() <= 17
  const businessDay = now.getDay() >= 1 && now.getDay() <= 5
  factors.timeAppropriate = businessHours && businessDay

  // Calculate overall risk level
  const failedFactors = Object.values(factors).filter(value => value === false).length
  if (failedFactors === 0) {
    factors.riskLevel = 'low'
  } else if (failedFactors <= 2) {
    factors.riskLevel = 'medium'
  } else {
    factors.riskLevel = 'high'
  }

  return {
    allow: factors.identityVerified && factors.deviceCompliant && factors.networkSecure,
    factors,
    riskLevel: factors.riskLevel
  }
}

function evaluatePolicy(policy: any, user: any, resource: string, action: string, context: any) {
  try {
    const conditions = JSON.parse(policy.conditions)
    
    // Check if policy conditions are met
    let conditionsMet = true
    const failedConditions = []

    // User attribute conditions
    if (conditions.user) {
      if (conditions.user.role && user.role !== conditions.user.role) {
        conditionsMet = false
        failedConditions.push(`User role mismatch: expected ${conditions.user.role}, got ${user.role}`)
      }
      if (conditions.user.department && user.department !== conditions.user.department) {
        conditionsMet = false
        failedConditions.push(`Department mismatch: expected ${conditions.user.department}, got ${user.department}`)
      }
    }

    // Action conditions
    if (conditions.actions && !conditions.actions.includes(action)) {
      conditionsMet = false
      failedConditions.push(`Action ${action} not allowed for this resource`)
    }

    // Time conditions
    if (conditions.time) {
      const now = new Date()
      if (conditions.time.businessHours && (now.getHours() < 9 || now.getHours() > 17)) {
        conditionsMet = false
        failedConditions.push('Access outside business hours')
      }
      if (conditions.time.businessDays && (now.getDay() === 0 || now.getDay() === 6)) {
        conditionsMet = false
        failedConditions.push('Access on weekend')
      }
    }

    // Network conditions
    if (conditions.network) {
      const isCorporateNetwork = context.ipAddress?.startsWith('192.168.') || 
                                 context.ipAddress?.startsWith('10.')
      if (conditions.network.corporateOnly && !isCorporateNetwork) {
        conditionsMet = false
        failedConditions.push('Access from non-corporate network')
      }
    }

    return {
      applicable: true,
      allow: conditionsMet ? policy.effect === 'allow' : policy.effect === 'deny',
      reason: conditionsMet ? 'Policy conditions met' : `Policy conditions failed: ${failedConditions.join(', ')}`,
      policyName: policy.name
    }

  } catch (error) {
    console.error('Policy evaluation error:', error)
    return {
      applicable: false,
      allow: false,
      reason: 'Policy evaluation failed',
      policyName: policy.name
    }
  }
}

function combineDecisions(zeroTrustEval: any, policyDecision: any) {
  // Zero-trust principles: deny by default, require explicit allow
  if (!zeroTrustEval.allow) {
    return {
      allow: false,
      reason: `Zero-trust conditions not met: ${Object.entries(zeroTrustEval.factors)
        .filter(([key, value]) => !value && key !== 'riskLevel')
        .map(([key]) => key)
        .join(', ')}`
    }
  }

  // If zero-trust conditions are met, apply policy decision
  if (policyDecision.allow && policyDecision.effect === 'allow') {
    return {
      allow: true,
      reason: `Access granted: ${policyDecision.reason}`
    }
  }

  // Default deny
  return {
    allow: false,
    reason: policyDecision.reason || 'Access denied by policy'
  }
}

// GET endpoint to retrieve zero-trust status
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json({ error: 'userId required' }, { status: 400 })
    }

    const user = await db.user.findUnique({
      where: { id: userId },
      include: {
        devices: true,
        sessions: {
          where: { isActive: true }
        },
        accessRequests: {
          orderBy: { timestamp: 'desc' },
          take: 10
        }
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Calculate current zero-trust status
    const activeSession = user.sessions.find(session => session.isActive)
    const trustedDevices = user.devices.filter(device => device.isTrusted)
    const recentDeniedRequests = user.accessRequests.filter(req => req.decision === 'deny').length

    return NextResponse.json({
      userId,
      zeroTrustStatus: {
        hasActiveSession: !!activeSession,
        trustedDeviceCount: trustedDevices.length,
        recentDenials: recentDeniedRequests,
        riskLevel: user.riskScore > 0.7 ? 'high' : user.riskScore > 0.3 ? 'medium' : 'low',
        lastAccess: user.accessRequests[0]?.timestamp
      }
    })

  } catch (error) {
    console.error('Zero-trust status error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}