import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import ZAI from 'z-ai-web-dev-sdk'

export async function POST(request: NextRequest) {
  try {
    const { userId, ipAddress, userAgent, deviceFingerprint, location } = await request.json()

    // Get user and their historical data
    const user = await db.user.findUnique({
      where: { id: userId },
      include: {
        authEvents: {
          where: {
            timestamp: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
            }
          },
          orderBy: { timestamp: 'desc' },
          take: 100
        },
        devices: {
          where: { isTrusted: true }
        }
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Check threat intelligence
    const threatIntel = await db.threatIntelligence.findUnique({
      where: { ipAddress }
    })

    // Extract features for ML model
    const features = await extractFeatures(user, {
      ipAddress,
      userAgent,
      deviceFingerprint,
      location,
      threatIntel
    })

    // Calculate risk score using ML simulation
    const riskScore = await calculateRiskScore(features)

    // Determine authentication requirements based on risk
    const authDecision = determineAuthRequirements(riskScore, features)

    // Log authentication event
    await db.authenticationEvent.create({
      data: {
        userId,
        ipAddress,
        userAgent,
        deviceFingerprint,
        location,
        riskScore,
        authMethod: authDecision.method,
        status: authDecision.status,
        factors: authDecision.factors,
        reason: authDecision.reason
      }
    })

    // Update user risk score
    await db.user.update({
      where: { id: userId },
      data: { riskScore }
    })

    return NextResponse.json({
      riskScore,
      decision: authDecision,
      features: {
        locationDeviation: features.locationDeviation,
        deviceTrust: features.deviceTrust,
        timeDeviation: features.timeDeviation,
        threatLevel: features.threatLevel
      }
    })

  } catch (error) {
    console.error('Adaptive auth error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

async function extractFeatures(user: any, context: any) {
  const now = new Date()
  const currentHour = now.getHours()
  const currentDay = now.getDay()
  
  // Geographic location deviation
  const recentLocations = user.authEvents
    .filter((event: any) => event.location)
    .slice(0, 10)
    .map((event: any) => event.location)
  
  const locationDeviation = recentLocations.length > 0 
    ? calculateLocationDeviation(context.location, recentLocations)
    : 0

  // Device trust assessment
  const trustedDevice = user.devices.find((device: any) => 
    device.deviceId === context.deviceFingerprint
  )
  const deviceTrust = trustedDevice ? 0.1 : 0.8

  // Time deviation analysis
  const userTimePatterns = analyzeTimePatterns(user.authEvents)
  const timeDeviation = calculateTimeDeviation(currentHour, currentDay, userTimePatterns)

  // Threat intelligence
  const threatLevel = context.threatIntel 
    ? (context.threatIntel.threatType === 'malicious' ? 1.0 : 
       context.threatIntel.threatType === 'suspicious' ? 0.5 : 0.0)
    : 0.0

  // Login frequency anomaly
  const recentLogins = user.authEvents.filter((event: any) => 
    event.timestamp > new Date(Date.now() - 24 * 60 * 60 * 1000)
  ).length
  const frequencyAnomaly = Math.min(recentLogins / 10, 1.0) // Normalize to 0-1

  return {
    locationDeviation,
    deviceTrust,
    timeDeviation,
    threatLevel,
    frequencyAnomaly,
    isNewDevice: !trustedDevice,
    accountAge: (Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60 * 24), // days
    previousIncidents: user.authEvents.filter((event: any) => event.status === 'blocked').length
  }
}

function calculateLocationDeviation(currentLocation: string, recentLocations: string[]): number {
  if (!currentLocation || recentLocations.length === 0) return 0.5
  
  // Simple simulation - in real implementation, use geolocation distance calculation
  const locationMatch = recentLocations.includes(currentLocation)
  return locationMatch ? 0.1 : 0.8
}

function analyzeTimePatterns(authEvents: any[]) {
  if (authEvents.length === 0) return { typicalHours: [], typicalDays: [] }
  
  const hourCounts = new Array(24).fill(0)
  const dayCounts = new Array(7).fill(0)
  
  authEvents.forEach(event => {
    const date = new Date(event.timestamp)
    hourCounts[date.getHours()]++
    dayCounts[date.getDay()]++
  })
  
  const typicalHours = hourCounts
    .map((count, hour) => ({ hour, count }))
    .filter(item => item.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map(item => item.hour)
  
  const typicalDays = dayCounts
    .map((count, day) => ({ day, count }))
    .filter(item => item.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
    .map(item => item.day)
  
  return { typicalHours, typicalDays }
}

function calculateTimeDeviation(currentHour: number, currentDay: number, patterns: any): number {
  const hourDeviation = patterns.typicalHours.includes(currentHour) ? 0.1 : 0.6
  const dayDeviation = patterns.typicalDays.includes(currentDay) ? 0.1 : 0.4
  return (hourDeviation + dayDeviation) / 2
}

async function calculateRiskScore(features: any): Promise<number> {
  // Simulate ML model - in real implementation, use actual ML model
  const weights = {
    locationDeviation: 0.182,
    deviceTrust: 0.157,
    timeDeviation: 0.121,
    threatLevel: 0.086,
    frequencyAnomaly: 0.098,
    isNewDevice: 0.113,
    accountAge: 0.041,
    previousIncidents: 0.025
  }
  
  let riskScore = 0
  riskScore += features.locationDeviation * weights.locationDeviation
  riskScore += features.deviceTrust * weights.deviceTrust
  riskScore += features.timeDeviation * weights.timeDeviation
  riskScore += features.threatLevel * weights.threatLevel
  riskScore += features.frequencyAnomaly * weights.frequencyAnomaly
  riskScore += (features.isNewDevice ? 1 : 0) * weights.isNewDevice
  riskScore += Math.min(features.accountAge / 365, 1) * weights.accountAge // Normalize account age
  riskScore += Math.min(features.previousIncidents / 5, 1) * weights.previousIncidents
  
  return Math.min(Math.max(riskScore, 0), 1) // Clamp between 0 and 1
}

function determineAuthRequirements(riskScore: number, features: any) {
  if (riskScore >= 0.85) {
    return {
      method: 'adaptive',
      status: 'blocked',
      factors: [],
      reason: `Critical risk detected: ${getRiskReasons(features)}`,
      requiresApproval: true
    }
  } else if (riskScore >= 0.67) {
    return {
      method: 'mfa',
      status: 'success',
      factors: ['password', 'totp', 'device_verification'],
      reason: `High risk detected: ${getRiskReasons(features)}`,
      requiresApproval: false
    }
  } else if (riskScore >= 0.33) {
    return {
      method: 'mfa',
      status: 'success',
      factors: ['password', 'totp'],
      reason: `Medium risk detected: ${getRiskReasons(features)}`,
      requiresApproval: false
    }
  } else {
    return {
      method: 'password',
      status: 'success',
      factors: ['password'],
      reason: 'Low risk access',
      requiresApproval: false
    }
  }
}

function getRiskReasons(features: any): string {
  const reasons = []
  
  if (features.locationDeviation > 0.5) reasons.push('unusual location')
  if (features.deviceTrust > 0.5) reasons.push('new device')
  if (features.timeDeviation > 0.5) reasons.push('unusual time')
  if (features.threatLevel > 0.5) reasons.push('threat intelligence')
  if (features.frequencyAnomaly > 0.7) reasons.push('unusual activity pattern')
  
  return reasons.join(', ') || 'anomalous behavior detected'
}