import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Hash passwords
  const adminPassword = await bcrypt.hash('admin123', 12)
  const userPassword = await bcrypt.hash('user123', 12)

  // Create sample users
  const users = await Promise.all([
    prisma.user.create({
      data: {
        email: 'admin@company.com',
        name: 'System Administrator',
        role: 'admin',
        department: 'IT',
        mfaEnabled: true,
        riskScore: 0.1,
        password: adminPassword,
        totpSecret: 'JBSWY3DPEHPK3PXP' // Demo secret
      }
    }),
    prisma.user.create({
      data: {
        email: 'john.doe@company.com',
        name: 'John Doe',
        role: 'user',
        department: 'Finance',
        mfaEnabled: true,
        riskScore: 0.2,
        password: userPassword,
        totpSecret: 'JBSWY3DPEHPK3PXQ' // Demo secret
      }
    }),
    prisma.user.create({
      data: {
        email: 'jane.smith@company.com',
        name: 'Jane Smith',
        role: 'manager',
        department: 'Finance',
        mfaEnabled: true,
        riskScore: 0.15,
        password: userPassword,
        totpSecret: 'JBSWY3DPEHPK3PXR' // Demo secret
      }
    }),
    prisma.user.create({
      data: {
        email: 'bob.wilson@company.com',
        name: 'Bob Wilson',
        role: 'user',
        department: 'Engineering',
        mfaEnabled: false,
        riskScore: 0.3,
        password: userPassword
      }
    })
  ])

  console.log('Created users:', users.length)

  // Create sample devices
  const devices = await Promise.all([
    prisma.userDevice.create({
      data: {
        userId: users[0].id,
        deviceId: 'device_admin_laptop',
        deviceName: 'Admin Laptop',
        deviceType: 'desktop',
        os: 'Windows 11',
        browser: 'Chrome 120',
        isTrusted: true,
        complianceScore: 0.95
      }
    }),
    prisma.userDevice.create({
      data: {
        userId: users[1].id,
        deviceId: 'device_john_phone',
        deviceName: 'John iPhone',
        deviceType: 'mobile',
        os: 'iOS 17',
        browser: 'Safari',
        isTrusted: true,
        complianceScore: 0.88
      }
    }),
    prisma.userDevice.create({
      data: {
        userId: users[2].id,
        deviceId: 'device_jane_laptop',
        deviceName: 'Jane MacBook',
        deviceType: 'desktop',
        os: 'macOS Sonoma',
        browser: 'Chrome 120',
        isTrusted: true,
        complianceScore: 0.92
      }
    })
  ])

  console.log('Created devices:', devices.length)

  // Create sample authentication events
  const authEvents = await Promise.all([
    prisma.authenticationEvent.create({
      data: {
        userId: users[0].id,
        ipAddress: '192.168.1.10',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        deviceFingerprint: 'device_admin_laptop',
        location: 'New York, NY',
        riskScore: 0.1,
        authMethod: 'password',
        status: 'success',
        factors: JSON.stringify(['password'])
      }
    }),
    prisma.authenticationEvent.create({
      data: {
        userId: users[1].id,
        ipAddress: '192.168.1.20',
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
        deviceFingerprint: 'device_john_phone',
        location: 'New York, NY',
        riskScore: 0.25,
        authMethod: 'mfa',
        status: 'success',
        factors: JSON.stringify(['password', 'totp'])
      }
    }),
    prisma.authenticationEvent.create({
      data: {
        userId: users[1].id,
        ipAddress: '203.0.113.1',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        deviceFingerprint: 'device_unknown',
        location: 'Beijing, China',
        riskScore: 0.85,
        authMethod: 'adaptive',
        status: 'blocked',
        factors: JSON.stringify([]),
        reason: 'Critical risk detected: unusual location, new device'
      }
    })
  ])

  console.log('Created auth events:', authEvents.length)

  // Create sample access policies
  const policies = await Promise.all([
    prisma.accessPolicy.create({
      data: {
        name: 'Finance Data Access',
        description: 'Finance department access to financial systems',
        policyType: 'abac',
        targetResources: JSON.stringify(['financial_reports', 'accounting_system', 'payroll']),
        conditions: JSON.stringify({
          user: { department: 'Finance' },
          device: { managed: true, complianceScore: 0.8 },
          network: { corporateOnly: true },
          time: { businessHours: true, businessDays: true }
        }),
        effect: 'allow',
        priority: 100
      }
    }),
    prisma.accessPolicy.create({
      data: {
        name: 'Admin System Access',
        description: 'Administrator access to all systems',
        policyType: 'rbac',
        targetResources: JSON.stringify(['*']),
        conditions: JSON.stringify({
          user: { role: 'admin' },
          device: { managed: true, complianceScore: 0.9 }
        }),
        effect: 'allow',
        priority: 1000
      }
    }),
    prisma.accessPolicy.create({
      data: {
        name: 'Block External Access',
        description: 'Block access from external networks',
        policyType: 'pbac',
        targetResources: JSON.stringify(['sensitive_data', 'admin_panels']),
        conditions: JSON.stringify({
          network: { corporateOnly: true }
        }),
        effect: 'deny',
        priority: 50
      }
    })
  ])

  console.log('Created policies:', policies.length)

  // Create sample threat intelligence
  const threatIntel = await Promise.all([
    prisma.threatIntelligence.create({
      data: {
        ipAddress: '203.0.113.1',
        threatType: 'malicious',
        confidence: 0.95,
        source: 'ThreatFeed_A'
      }
    }),
    prisma.threatIntelligence.create({
      data: {
        ipAddress: '198.51.100.1',
        threatType: 'suspicious',
        confidence: 0.7,
        source: 'ThreatFeed_B'
      }
    }),
    prisma.threatIntelligence.create({
      data: {
        ipAddress: '192.0.2.1',
        threatType: 'clean',
        confidence: 0.99,
        source: 'Whitelist'
      }
    })
  ])

  console.log('Created threat intelligence records:', threatIntel.length)

  // Create sample user sessions
  const sessions = await Promise.all([
    prisma.userSession.create({
      data: {
        userId: users[0].id,
        sessionToken: 'session_admin_123',
        ipAddress: '192.168.1.10',
        deviceFingerprint: 'device_admin_laptop',
        riskLevel: 'low'
      }
    }),
    prisma.userSession.create({
      data: {
        userId: users[1].id,
        sessionToken: 'session_john_456',
        ipAddress: '192.168.1.20',
        deviceFingerprint: 'device_john_phone',
        riskLevel: 'medium'
      }
    })
  ])

  console.log('Created sessions:', sessions.length)

  console.log('Database seeding completed!')
  console.log('Demo credentials:')
  console.log('Admin: admin@company.com / admin123')
  console.log('User: john.doe@company.com / user123')
  console.log('User: jane.smith@company.com / user123')
  console.log('User: bob.wilson@company.com / user123')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })