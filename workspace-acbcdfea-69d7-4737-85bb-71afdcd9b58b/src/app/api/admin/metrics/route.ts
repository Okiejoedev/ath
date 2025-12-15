import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    // Get system metrics
    const [
      totalUsers,
      activeSessions,
      blockedAttempts,
      policiesActive,
      threatsDetected
    ] = await Promise.all([
      db.user.count({ where: { isActive: true } }),
      db.userSession.count({ where: { isActive: true } }),
      db.authenticationEvent.count({
        where: {
          status: 'blocked',
          timestamp: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
          }
        }
      }),
      db.accessPolicy.count({ where: { isActive: true } }),
      db.threatIntelligence.count({
        where: {
          isActive: true,
          threatType: {
            in: ['malicious', 'suspicious']
          }
        }
      })
    ])

    // Calculate average risk score
    const usersWithRisk = await db.user.findMany({
      select: { riskScore: true }
    })
    const avgRiskScore = usersWithRisk.length > 0 
      ? usersWithRisk.reduce((sum, user) => sum + user.riskScore, 0) / usersWithRisk.length
      : 0

    return NextResponse.json({
      totalUsers,
      activeSessions,
      blockedAttempts,
      policiesActive,
      avgRiskScore,
      threatsDetected
    })

  } catch (error) {
    console.error('Metrics error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}