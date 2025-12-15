"use client"

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Shield, Lock, Bot, AlertTriangle, CheckCircle, Clock, User, Eye, EyeOff, Smartphone, Mail } from 'lucide-react'

interface AuthState {
  isAuthenticated: boolean
  user: any
  session: any
  riskLevel: string
}

export default function AuthenticationSystem() {
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    user: null,
    session: null,
    riskLevel: 'low'
  })
  
  const [loginData, setLoginData] = useState({
    email: '',
    password: '',
    totpCode: ''
  })
  
  const [registerData, setRegisterData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    department: ''
  })
  
  const [showPassword, setShowPassword] = useState(false)
  const [authResult, setAuthResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [mfaRequired, setMfaRequired] = useState(false)

  useEffect(() => {
    // Check for existing session
    checkExistingSession()
  }, [])

  const checkExistingSession = async () => {
    try {
      const sessionToken = localStorage.getItem('sessionToken')
      if (sessionToken) {
        const response = await fetch('/api/auth/validate-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionToken })
        })
        
        if (response.ok) {
          const sessionData = await response.json()
          setAuthState({
            isAuthenticated: true,
            user: sessionData.user,
            session: sessionData.session,
            riskLevel: sessionData.riskLevel
          })
        }
      }
    } catch (error) {
      console.error('Session validation failed:', error)
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setAuthResult(null)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginData.email,
          password: loginData.password,
          totpCode: loginData.totpCode,
          context: {
            ipAddress: await getClientIP(),
            userAgent: navigator.userAgent,
            deviceFingerprint: generateDeviceFingerprint(),
            location: 'Unknown' // In production, use geolocation API
          }
        })
      })

      const result = await response.json()

      if (response.ok) {
        if (result.requiresMFA && !mfaRequired) {
          setMfaRequired(true)
          setAuthResult(result)
        } else {
          localStorage.setItem('sessionToken', result.sessionToken)
          setAuthState({
            isAuthenticated: true,
            user: result.user,
            session: result.session,
            riskLevel: result.riskLevel
          })
        }
      } else {
        setAuthResult(result)
      }
    } catch (error) {
      setAuthResult({ error: 'Authentication failed. Please try again.' })
    }
    
    setLoading(false)
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    if (registerData.password !== registerData.confirmPassword) {
      setAuthResult({ error: 'Passwords do not match' })
      setLoading(false)
      return
    }

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registerData)
      })

      const result = await response.json()
      
      if (response.ok) {
        setAuthResult({ success: 'Registration successful! Please check your email for verification.' })
        setRegisterData({ name: '', email: '', password: '', confirmPassword: '', department: '' })
      } else {
        setAuthResult(result)
      }
    } catch (error) {
      setAuthResult({ error: 'Registration failed. Please try again.' })
    }
    
    setLoading(false)
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionToken: localStorage.getItem('sessionToken') })
      })
    } catch (error) {
      console.error('Logout error:', error)
    }
    
    localStorage.removeItem('sessionToken')
    setAuthState({
      isAuthenticated: false,
      user: null,
      session: null,
      riskLevel: 'low'
    })
    setLoginData({ email: '', password: '', totpCode: '' })
    setMfaRequired(false)
  }

  const getClientIP = async () => {
    // In production, use a real IP detection service
    return '192.168.1.100'
  }

  const generateDeviceFingerprint = () => {
    // Simple device fingerprinting
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.textBaseline = 'top'
      ctx.font = '14px Arial'
      ctx.fillText('Device fingerprint', 2, 2)
    }
    return btoa(navigator.userAgent + screen.width + screen.height + canvas.toDataURL()).substring(0, 32)
  }

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'critical': return 'destructive'
      case 'high': return 'destructive'
      case 'medium': return 'default'
      case 'low': return 'secondary'
      default: return 'secondary'
    }
  }

  if (authState.isAuthenticated) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Welcome, {authState.user.name}</h1>
              <p className="text-muted-foreground">Secure Authentication System</p>
            </div>
            <div className="flex items-center gap-4">
              <Badge variant={getRiskColor(authState.riskLevel) as any}>
                Risk Level: {authState.riskLevel.toUpperCase()}
              </Badge>
              <Button onClick={handleLogout} variant="outline">
                Logout
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  User Profile
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Email</span>
                  <span className="text-sm font-medium">{authState.user.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Department</span>
                  <span className="text-sm font-medium">{authState.user.department}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Role</span>
                  <span className="text-sm font-medium">{authState.user.role}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">MFA Enabled</span>
                  <span className="text-sm font-medium">{authState.user.mfaEnabled ? 'Yes' : 'No'}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Security Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Session Active</span>
                  <Badge variant="outline">Yes</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Risk Score</span>
                  <span className="text-sm font-medium">{(authState.user.riskScore * 100).toFixed(1)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Last Login</span>
                  <span className="text-sm font-medium">{new Date(authState.user.lastLogin).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Account Status</span>
                  <Badge variant="outline" className="text-green-600">Active</Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lock className="h-5 w-5" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button className="w-full" variant="outline">
                  View Access Logs
                </Button>
                <Button className="w-full" variant="outline">
                  Manage Devices
                </Button>
                <Button className="w-full" variant="outline">
                  Security Settings
                </Button>
                <Button className="w-full" variant="outline">
                  Request Access
                </Button>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Recent Authentication Events</CardTitle>
              <CardDescription>Your recent login and authentication activity</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <div>
                      <p className="font-medium text-sm">Successful Login</p>
                      <p className="text-xs text-muted-foreground">Current session</p>
                    </div>
                  </div>
                  <Badge variant="outline">Just now</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Shield className="h-8 w-8" />
            <h1 className="text-2xl font-bold">SecureAuth System</h1>
          </div>
          <p className="text-muted-foreground">
            Advanced authentication with ML-based risk assessment and zero-trust architecture
          </p>
        </div>

        <Tabs defaultValue="login" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Login</TabsTrigger>
            <TabsTrigger value="register">Register</TabsTrigger>
          </TabsList>

          <TabsContent value="login" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Sign In</CardTitle>
                <CardDescription>
                  Enter your credentials to access the system
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={loginData.email}
                      onChange={(e) => setLoginData({...loginData, email: e.target.value})}
                      placeholder="Enter your email"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        value={loginData.password}
                        onChange={(e) => setLoginData({...loginData, password: e.target.value})}
                        placeholder="Enter your password"
                        required
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>

                  {mfaRequired && (
                    <div className="space-y-2">
                      <Label htmlFor="totpCode">MFA Code</Label>
                      <Input
                        id="totpCode"
                        type="text"
                        value={loginData.totpCode}
                        onChange={(e) => setLoginData({...loginData, totpCode: e.target.value})}
                        placeholder="Enter 6-digit code"
                        maxLength={6}
                      />
                    </div>
                  )}

                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? 'Authenticating...' : 'Sign In'}
                  </Button>
                </form>

                {authResult && (
                  <Alert className="mt-4">
                    {authResult.error ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : (
                      <CheckCircle className="h-4 w-4" />
                    )}
                    <AlertDescription>
                      {authResult.error || authResult.message}
                    </AlertDescription>
                  </Alert>
                )}

                {authResult && authResult.riskScore !== undefined && (
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Risk Assessment</span>
                      <Badge variant={getRiskColor(authResult.riskLevel) as any}>
                        {(authResult.riskScore * 100).toFixed(1)}% - {authResult.riskLevel}
                      </Badge>
                    </div>
                    {authResult.decision && (
                      <Alert>
                        <Shield className="h-4 w-4" />
                        <AlertDescription>
                          {authResult.decision.reason}
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="register" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Create Account</CardTitle>
                <CardDescription>
                  Register for a new account
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="regName">Full Name</Label>
                    <Input
                      id="regName"
                      type="text"
                      value={registerData.name}
                      onChange={(e) => setRegisterData({...registerData, name: e.target.value})}
                      placeholder="Enter your full name"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="regEmail">Email</Label>
                    <Input
                      id="regEmail"
                      type="email"
                      value={registerData.email}
                      onChange={(e) => setRegisterData({...registerData, email: e.target.value})}
                      placeholder="Enter your email"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="regDepartment">Department</Label>
                    <Input
                      id="regDepartment"
                      type="text"
                      value={registerData.department}
                      onChange={(e) => setRegisterData({...registerData, department: e.target.value})}
                      placeholder="Enter your department"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="regPassword">Password</Label>
                    <Input
                      id="regPassword"
                      type="password"
                      value={registerData.password}
                      onChange={(e) => setRegisterData({...registerData, password: e.target.value})}
                      placeholder="Create a strong password"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="regConfirmPassword">Confirm Password</Label>
                    <Input
                      id="regConfirmPassword"
                      type="password"
                      value={registerData.confirmPassword}
                      onChange={(e) => setRegisterData({...registerData, confirmPassword: e.target.value})}
                      placeholder="Confirm your password"
                      required
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? 'Creating Account...' : 'Create Account'}
                  </Button>
                </form>

                {authResult && (
                  <Alert className="mt-4">
                    {authResult.error ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : (
                      <CheckCircle className="h-4 w-4" />
                    )}
                    <AlertDescription>
                      {authResult.error || authResult.success}
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}