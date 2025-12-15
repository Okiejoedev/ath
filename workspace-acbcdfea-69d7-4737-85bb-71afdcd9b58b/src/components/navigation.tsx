"use client"

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Shield, Play } from 'lucide-react'

export default function Navigation() {
  const pathname = usePathname()

  return (
    <div className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        <div className="mr-4 flex">
          <Link href="/" className="mr-6 flex items-center space-x-2">
            <Shield className="h-6 w-6" />
            <span className="font-bold">AuthControl</span>
          </Link>
        </div>
        
        <nav className="flex items-center space-x-4 text-sm font-medium">
          <Link href="/">
            <Button variant={pathname === '/' ? 'default' : 'ghost'}>
              Dashboard
            </Button>
          </Link>
          <Link href="/demo">
            <Button variant={pathname === '/demo' ? 'default' : 'ghost'}>
              <Play className="h-4 w-4 mr-2" />
              Try Demo
            </Button>
          </Link>
        </nav>
      </div>
    </div>
  )
}