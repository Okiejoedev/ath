import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import ZAI from 'z-ai-web-dev-sdk'

export async function POST(request: NextRequest) {
  try {
    const { businessRequirement, policyType, language } = await request.json()

    if (!businessRequirement || !policyType || !language) {
      return NextResponse.json({ 
        error: 'businessRequirement, policyType, and language are required' 
      }, { status: 400 })
    }

    // Initialize ZAI SDK
    const zai = await ZAI.create()

    // Create the prompt for LLM
    const prompt = createPolicyPrompt(businessRequirement, policyType, language)

    // Generate policy using LLM
    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `You are a cybersecurity policy expert with deep knowledge of access control models including RBAC, ABAC, and PBAC. Your task is to translate business security requirements into formal technical policies that are both secure and implementable. Always ensure policies follow the principle of least privilege and include proper audit provisions.`
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.3, // Lower temperature for more consistent policy generation
      max_tokens: 2000
    })

    const generatedPolicy = completion.choices[0]?.message?.content

    if (!generatedPolicy) {
      return NextResponse.json({ error: 'Failed to generate policy' }, { status: 500 })
    }

    // Verify the generated policy
    const verificationResults = await verifyPolicy(generatedPolicy, policyType, language)

    // Store the translation
    const policyTranslation = await db.policyTranslation.create({
      data: {
        businessRequirement,
        generatedPolicy,
        policyType,
        language,
        status: verificationResults.isValid ? 'verified' : 'draft',
        verificationResults: JSON.stringify(verificationResults),
        llmResponse: JSON.stringify(completion)
      }
    })

    return NextResponse.json({
      id: policyTranslation.id,
      businessRequirement,
      generatedPolicy,
      policyType,
      language,
      status: policyTranslation.status,
      verificationResults,
      confidence: verificationResults.confidence
    })

  } catch (error) {
    console.error('LLM policy generation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

function createPolicyPrompt(businessRequirement: string, policyType: string, language: string): string {
  const languageSpecs = {
    'abac-xml': {
      format: 'XML format with proper nesting and attributes',
      example: `<policy id="FIN001">
  <description>Finance department access policy</description>
  <rule effect="allow">
    <condition>
      <user.department eq="Finance"/>
      <device.managed eq="true"/>
      <time.business_hours eq="true"/>
    </condition>
    <action>audit</action>
  </rule>
</policy>`
    },
    'azure-policy': {
      format: 'Azure Policy JSON format',
      example: `{
  "if": {
    "allOf": [
      {"field": "type", "equals": "Microsoft.Storage/storageAccounts"},
      {"field": "location", "in": ["eastus", "westus"]}
    ]
  },
  "then": {
    "effect": "deny"
  }
}`
    },
    'firewall-rules': {
      format: 'Firewall rule format',
      example: `# Finance network access rules
allow tcp from 192.168.1.0/24 to 10.0.1.0/24 port 443
deny all from any to 10.0.1.100/32`
    },
    'rbac': {
      format: 'Role-based access control format',
      example: `role: finance_read
resources:
  - /finance/reports/*
permissions:
  - read
users:
  - finance_team`
    }
  }

  const spec = languageSpecs[language as keyof typeof languageSpecs] || languageSpecs['abac-xml']

  return `Generate a ${policyType.toUpperCase()} access control policy in ${language.toUpperCase()} format based on this business requirement:

"${businessRequirement}"

Requirements:
1. Use the ${spec.format}
2. Include proper security conditions (user attributes, device compliance, time restrictions, network location)
3. Follow the principle of least privilege
4. Include audit/logging provisions
5. Ensure policy is syntactically correct for the target language
6. Add explanatory comments where appropriate

Example format:
${spec.example}

Please generate only the policy code without additional explanation, unless comments are part of the policy format.`
}

async function verifyPolicy(generatedPolicy: string, policyType: string, language: string) {
  const verificationResults = {
    isValid: true,
    errors: [] as string[],
    warnings: [] as string[],
    confidence: 0.0,
    checks: {
      syntactic: false,
      semantic: false,
      security: false,
      completeness: false
    }
  }

  // Syntactic verification
  try {
    if (language === 'abac-xml') {
      verificationResults.checks.syntactic = verifyXMLSyntax(generatedPolicy)
    } else if (language === 'azure-policy') {
      verificationResults.checks.syntactic = verifyJSONSyntax(generatedPolicy)
    } else if (language === 'rbac') {
      verificationResults.checks.syntactic = verifyYAMLSyntax(generatedPolicy)
    } else {
      verificationResults.checks.syntactic = true // Basic text verification for other formats
    }
  } catch (error) {
    verificationResults.errors.push(`Syntax error: ${error}`)
    verificationResults.checks.syntactic = false
  }

  // Semantic verification
  verificationResults.checks.semantic = verifyPolicySemantics(generatedPolicy, policyType)
  if (!verificationResults.checks.semantic) {
    verificationResults.warnings.push('Policy semantics may be unclear or incomplete')
  }

  // Security verification
  verificationResults.checks.security = verifySecurityPrinciples(generatedPolicy)
  if (!verificationResults.checks.security) {
    verificationResults.warnings.push('Policy may not follow security best practices')
  }

  // Completeness verification
  verificationResults.checks.completeness = verifyPolicyCompleteness(generatedPolicy)
  if (!verificationResults.checks.completeness) {
    verificationResults.warnings.push('Policy may be missing required elements')
  }

  // Calculate overall confidence
  const passedChecks = Object.values(verificationResults.checks).filter(Boolean).length
  verificationResults.confidence = passedChecks / Object.keys(verificationResults.checks).length

  // Determine if policy is valid
  verificationResults.isValid = 
    verificationResults.checks.syntactic && 
    verificationResults.confidence >= 0.75 &&
    verificationResults.errors.length === 0

  return verificationResults
}

function verifyXMLSyntax(policy: string): boolean {
  try {
    // Basic XML syntax verification
    const xmlRegex = /<[^>]+>.*<\/[^>]+>/gs
    const hasValidTags = xmlRegex.test(policy)
    const hasClosingTags = (policy.match(/</g) || []).length === (policy.match(/>/g) || []).length
    return hasValidTags && hasClosingTags
  } catch {
    return false
  }
}

function verifyJSONSyntax(policy: string): boolean {
  try {
    JSON.parse(policy)
    return true
  } catch {
    return false
  }
}

function verifyYAMLSyntax(policy: string): boolean {
  // Basic YAML verification - check for proper indentation and key-value pairs
  const lines = policy.split('\n')
  let hasValidStructure = false
  
  for (const line of lines) {
    if (line.trim() && !line.trim().startsWith('#')) {
      const hasColon = line.includes(':')
      if (hasColon) {
        hasValidStructure = true
        break
      }
    }
  }
  
  return hasValidStructure
}

function verifyPolicySemantics(policy: string, policyType: string): boolean {
  // Check if policy contains expected elements for the policy type
  const requiredElements = {
    'abac': ['condition', 'rule', 'effect'],
    'rbac': ['role', 'permissions', 'users'],
    'pbac': ['policy', 'target', 'action'],
    'default': ['condition', 'action']
  }

  const elements = requiredElements[policyType as keyof typeof requiredElements] || requiredElements.default
  return elements.some(element => 
    policy.toLowerCase().includes(element.toLowerCase())
  )
}

function verifySecurityPrinciples(policy: string): boolean {
  // Check for security best practices
  const securityIndicators = [
    'least privilege',
    'audit',
    'log',
    'deny',
    'condition',
    'verify',
    'authenticate'
  ]

  return securityIndicators.some(indicator => 
    policy.toLowerCase().includes(indicator)
  )
}

function verifyPolicyCompleteness(policy: string): boolean {
  // Check if policy has sufficient content
  const minLength = 50 // Minimum reasonable policy length
  const hasConditions = policy.toLowerCase().includes('condition') || 
                       policy.toLowerCase().includes('if') ||
                       policy.toLowerCase().includes('when')
  
  return policy.length > minLength && hasConditions
}

// GET endpoint to retrieve policy translations
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const policyType = searchParams.get('policyType')

    const where: any = {}
    if (status) where.status = status
    if (policyType) where.policyType = policyType

    const translations = await db.policyTranslation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 20
    })

    return NextResponse.json({
      translations: translations.map(t => ({
        id: t.id,
        businessRequirement: t.businessRequirement,
        policyType: t.policyType,
        language: t.language,
        status: t.status,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt
      }))
    })

  } catch (error) {
    console.error('Policy translations retrieval error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT endpoint to update policy status
export async function PUT(request: NextRequest) {
  try {
    const { id, status } = await request.json()

    if (!id || !status) {
      return NextResponse.json({ error: 'id and status are required' }, { status: 400 })
    }

    const updatedTranslation = await db.policyTranslation.update({
      where: { id },
      data: { 
        status,
        updatedAt: new Date()
      }
    })

    return NextResponse.json(updatedTranslation)

  } catch (error) {
    console.error('Policy update error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}