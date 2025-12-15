"use client"

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Shield, Lock, Bot, AlertTriangle, CheckCircle, Clock, User, MapPin, Smartphone } from 'lucide-react'

export default function DemoPage() {
  const [authResult, setAuthResult] = useState<any>(null)
  const [zeroTrustResult, setZeroTrustResult] = useState<any>(null)
  const [llmResult, setLlmResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  // Adaptive Authentication Demo
  const [authData, setAuthData] = useState({
    userId: 'user_123',
    ipAddress: '192.168.1.100',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    deviceFingerprint: 'device_abc123',
    location: 'New York, NY'
  })

  // Zero-Trust Demo
  const [accessData, setAccessData] = useState({
    userId: 'user_123',
    resource: 'financial_reports',
    action: 'read',
    context: {
      deviceFingerprint: 'device_abc123',
      ipAddress: '192.168.1.100',
      corporateNetwork: true,
      vpnConnected: false
    }
  })

  // LLM Policy Demo
  const [policyData, setPolicyData] = useState({
    businessRequirement: 'Finance department should access financial systems only during business hours (8 AM - 6 PM, Monday-Friday), from company network, using company-managed devices with current antivirus definitions.',
    policyType: 'abac',
    language: 'abac-xml'
  })

  const testAdaptiveAuth = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/adaptive-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authData)
      })
      const result = await response.json()
      setAuthResult(result)
    } catch (error) {
      setAuthResult({ error: 'Failed to test adaptive authentication' })
    }
    setLoading(false)
  }

  const testZeroTrust = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/zero-trust', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(accessData)
      })
      const result = await response.json()
      setZeroTrustResult(result)
    } catch (error) {
      setZeroTrustResult({ error: 'Failed to test zero-trust access' })
    }
    setLoading(false)
  }

  const testLLMPolicy = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/llm-policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(policyData)
      })
      const result = await response.json()
      setLlmResult(result)
    } catch (error) {
      setLlmResult({ error: 'Failed to generate policy' })
    }
    setLoading(false)
  }

  const getRiskColor = (score: number) => {
    if (score >= 0.85) return 'destructive'
    if (score >= 0.67) return 'destructive'
    if (score >= 0.33) return 'default'
    return 'secondary'
  }

  const getRiskLabel = (score: number) => {
    if (score >= 0.85) return 'Critical'
    if (score >= 0.67) return 'High'
    if (score >= 0.33) return 'Medium'
    return 'Low'
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold">Authentication & Access Control Demo</h1>
          <p className="text-muted-foreground">
            Test the three security approaches: Adaptive Authentication, Zero-Trust Framework, and AI Policy Generation
          </p>
        </div>

        <Tabs defaultValue="adaptive-auth" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="adaptive-auth">Adaptive Auth</TabsTrigger>
            <TabsTrigger value="zero-trust">Zero Trust</TabsTrigger>
            <TabsTrigger value="ai-policy">AI Policy</TabsTrigger>
          </TabsList>

          {/* Adaptive Authentication Demo */}
          <TabsContent value="adaptive-auth" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Risk-Based Adaptive Authentication
                </CardTitle>
                <CardDescription>
                  Test machine learning-based authentication that adapts to risk factors
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="userId">User ID</Label>
                    <Input
                      id="userId"
                      value={authData.userId}
                      onChange={(e) => setAuthData({...authData, userId: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ipAddress">IP Address</Label>
                    <Input
                      id="ipAddress"
                      value={authData.ipAddress}
                      onChange={(e) => setAuthData({...authData, ipAddress: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      value={authData.location}
                      onChange={(e) => setAuthData({...authData, location: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="deviceFingerprint">Device Fingerprint</Label>
                    <Input
                      id="deviceFingerprint"
                      value={authData.deviceFingerprint}
                      onChange={(e) => setAuthData({...authData, deviceFingerprint: e.target.value})}
                    />
                  </div>
                </div>
                
                <Button onClick={testAdaptiveAuth} disabled={loading} className="w-full">
                  {loading ? 'Testing...' : 'Test Adaptive Authentication'}
                </Button>

                {authResult && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Badge variant={getRiskColor(authResult.riskScore) as any}>
                        Risk Score: {(authResult.riskScore * 100).toFixed(1)}% ({getRiskLabel(authResult.riskScore)})
                      </Badge>
                      {authResult.decision.status === 'success' ? (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-red-600" />
                      )}
                    </div>

                    <Alert>
                      <AlertDescription>
                        <strong>Decision:</strong> {authResult.decision.method} authentication
                        {authResult.decision.factors.length > 0 && (
                          <span> with factors: {authResult.decision.factors.join(', ')}</span>
                        )}
                      </AlertDescription>
                    </Alert>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div className="text-center p-3 bg-gray-50 rounded">
                        <MapPin className="h-4 w-4 mx-auto mb-1" />
                        <div>Location Deviation</div>
                        <div className="font-medium">{(authResult.features.locationDeviation * 100).toFixed(1)}%</div>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded">
                        <Smartphone className="h-4 w-4 mx-auto mb-1" />
                        <div>Device Trust</div>
                        <div className="font-medium">{(authResult.features.deviceTrust * 100).toFixed(1)}%</div>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded">
                        <Clock className="h-4 w-4 mx-auto mb-1" />
                        <div>Time Deviation</div>
                        <div className="font-medium">{(authResult.features.timeDeviation * 100).toFixed(1)}%</div>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded">
                        <AlertTriangle className="h-4 w-4 mx-auto mb-1" />
                        <div>Threat Level</div>
                        <div className="font-medium">{(authResult.features.threatLevel * 100).toFixed(1)}%</div>
                      </div>
                    </div>

                    {authResult.decision.reason && (
                      <Alert>
                        <AlertDescription>
                          <strong>Reason:</strong> {authResult.decision.reason}
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Zero-Trust Demo */}
          <TabsContent value="zero-trust" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lock className="h-5 w-5" />
                  Zero-Trust Access Control
                </CardTitle>
                <CardDescription>
                  Test continuous verification and least privilege access control
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="ztUserId">User ID</Label>
                    <Input
                      id="ztUserId"
                      value={accessData.userId}
                      onChange={(e) => setAccessData({...accessData, userId: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="resource">Resource</Label>
                    <Input
                      id="resource"
                      value={accessData.resource}
                      onChange={(e) => setAccessData({...accessData, resource: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="action">Action</Label>
                    <Select value={accessData.action} onValueChange={(value) => setAccessData({...accessData, action: value})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="read">Read</SelectItem>
                        <SelectItem value="write">Write</SelectItem>
                        <SelectItem value="execute">Execute</SelectItem>
                        <SelectItem value="delete">Delete</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ztIpAddress">IP Address</Label>
                    <Input
                      id="ztIpAddress"
                      value={accessData.context.ipAddress}
                      onChange={(e) => setAccessData({
                        ...accessData, 
                        context: {...accessData.context, ipAddress: e.target.value}
                      })}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={accessData.context.corporateNetwork}
                      onChange={(e) => setAccessData({
                        ...accessData,
                        context: {...accessData.context, corporateNetwork: e.target.checked}
                      })}
                    />
                    Corporate Network
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={accessData.context.vpnConnected}
                      onChange={(e) => setAccessData({
                        ...accessData,
                        context: {...accessData.context, vpnConnected: e.target.checked}
                      })}
                    />
                    VPN Connected
                  </label>
                </div>
                
                <Button onClick={testZeroTrust} disabled={loading} className="w-full">
                  {loading ? 'Testing...' : 'Test Zero-Trust Access'}
                </Button>

                {zeroTrustResult && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Badge variant={zeroTrustResult.decision === 'allow' ? 'default' : 'destructive'}>
                        {zeroTrustResult.decision.toUpperCase()}
                      </Badge>
                      {zeroTrustResult.decision === 'allow' ? (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-red-600" />
                      )}
                    </div>

                    <Alert>
                      <AlertDescription>
                        <strong>Reason:</strong> {zeroTrustResult.reason}
                      </AlertDescription>
                    </Alert>

                    {zeroTrustResult.zeroTrustFactors && (
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                        <div className="text-center p-3 bg-gray-50 rounded">
                          <User className="h-4 w-4 mx-auto mb-1" />
                          <div>Identity Verified</div>
                          <div className="font-medium">
                            {zeroTrustResult.zeroTrustFactors.identityVerified ? '✓' : '✗'}
                          </div>
                        </div>
                        <div className="text-center p-3 bg-gray-50 rounded">
                          <Smartphone className="h-4 w-4 mx-auto mb-1" />
                          <div>Device Compliant</div>
                          <div className="font-medium">
                            {zeroTrustResult.zeroTrustFactors.deviceCompliant ? '✓' : '✗'}
                          </div>
                        </div>
                        <div className="text-center p-3 bg-gray-50 rounded">
                          <Lock className="h-4 w-4 mx-auto mb-1" />
                          <div>Network Secure</div>
                          <div className="font-medium">
                            {zeroTrustResult.zeroTrustFactors.networkSecure ? '✓' : '✗'}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* AI Policy Demo */}
          <TabsContent value="ai-policy" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bot className="h-5 w-5" />
                  AI/LLM Policy Generation
                </CardTitle>
                <CardDescription>
                  Generate security policies from natural language requirements using AI
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="businessRequirement">Business Requirement</Label>
                    <Textarea
                      id="businessRequirement"
                      value={policyData.businessRequirement}
                      onChange={(e) => setPolicyData({...policyData, businessRequirement: e.target.value})}
                      rows={4}
                      placeholder="Describe your security policy requirements in natural language..."
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="policyType">Policy Type</Label>
                      <Select value={policyData.policyType} onValueChange={(value) => setPolicyData({...policyData, policyType: value})}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="abac">Attribute-Based Access Control (ABAC)</SelectItem>
                          <SelectItem value="rbac">Role-Based Access Control (RBAC)</SelectItem>
                          <SelectItem value="pbac">Policy-Based Access Control (PBAC)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="language">Output Language</Label>
                      <Select value={policyData.language} onValueChange={(value) => setPolicyData({...policyData, language: value})}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="abac-xml">ABAC XML</SelectItem>
                          <SelectItem value="azure-policy">Azure Policy</SelectItem>
                          <SelectItem value="firewall-rules">Firewall Rules</SelectItem>
                          <SelectItem value="rbac">RBAC Format</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                
                <Button onClick={testLLMPolicy} disabled={loading} className="w-full">
                  {loading ? 'Generating...' : 'Generate Policy with AI'}
                </Button>

                {llmResult && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Badge variant={llmResult.status === 'verified' ? 'default' : 'secondary'}>
                        Status: {llmResult.status}
                      </Badge>
                      <Badge variant="outline">
                        Confidence: {(llmResult.confidence * 100).toFixed(1)}%
                      </Badge>
                    </div>

                    {llmResult.verificationResults && (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div className="text-center p-3 bg-gray-50 rounded">
                          <div>Syntactic</div>
                          <div className="font-medium">
                            {llmResult.verificationResults.checks.syntactic ? '✓' : '✗'}
                          </div>
                        </div>
                        <div className="text-center p-3 bg-gray-50 rounded">
                          <div>Semantic</div>
                          <div className="font-medium">
                            {llmResult.verificationResults.checks.semantic ? '✓' : '✗'}
                          </div>
                        </div>
                        <div className="text-center p-3 bg-gray-50 rounded">
                          <div>Security</div>
                          <div className="font-medium">
                            {llmResult.verificationResults.checks.security ? '✓' : '✗'}
                          </div>
                        </div>
                        <div className="text-center p-3 bg-gray-50 rounded">
                          <div>Completeness</div>
                          <div className="font-medium">
                            {llmResult.verificationResults.checks.completeness ? '✓' : '✗'}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label>Generated Policy</Label>
                      <Textarea
                        value={llmResult.generatedPolicy}
                        readOnly
                        rows={12}
                        className="font-mono text-sm"
                      />
                    </div>

                    {llmResult.verificationResults?.warnings?.length > 0 && (
                      <Alert>
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>
                          <strong>Warnings:</strong>
                          <ul className="list-disc list-inside mt-1">
                            {llmResult.verificationResults.warnings.map((warning: string, index: number) => (
                              <li key={index}>{warning}</li>
                            ))}
                          </ul>
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}