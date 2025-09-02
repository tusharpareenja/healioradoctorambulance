"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Ambulance, Stethoscope, Shield, Heart } from "lucide-react"
import { useRouter } from "next/navigation"

export default function LoginPage() {
  const [ambulanceCredentials, setAmbulanceCredentials] = useState({ email: "", password: "" })
  const [doctorCredentials, setDoctorCredentials] = useState({ email: "", password: "" })
  const [error, setError] = useState<string>("")
  const router = useRouter()

  const handleAmbulanceLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    try {
      const res = await fetch("https://healiorabackend.rawcode.online/api/v1/users/credential/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: ambulanceCredentials.email, password: ambulanceCredentials.password }),
      })

      if (!res.ok) {
        const message = await res.text()
        throw new Error(message || "Login failed")
      }

      const data = await res.json().catch(() => ({}))

      const roleCandidate = (data?.role ?? data?.user?.role ?? data?.data?.user?.role ?? data?.user_type ?? data?.type ?? "").toString().toLowerCase()
      const derivedRole = roleCandidate.includes("ambulance")
        ? "ambulance"
        : roleCandidate.includes("doctor") || roleCandidate.includes("physician") || roleCandidate.includes("medical")
        ? "doctor"
        : "ambulance"

      const token = data?.token ?? data?.access_token ?? data?.data?.token ?? data?.data?.access_token

      localStorage.setItem("userType", derivedRole)
      localStorage.setItem("userId", ambulanceCredentials.email)
      if (token) localStorage.setItem("authToken", String(token))
      router.push("/dashboard")
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unable to login"
      setError(msg)
    }
  }

  const handleDoctorLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    try {
      const res = await fetch("https://healiorabackend.rawcode.online/api/v1/users/credential/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: doctorCredentials.email, password: doctorCredentials.password }),
      })

      if (!res.ok) {
        const message = await res.text()
        throw new Error(message || "Login failed")
      }

      const data = await res.json().catch(() => ({}))

      const roleCandidate = (data?.role ?? data?.user?.role ?? data?.data?.user?.role ?? data?.user_type ?? data?.type ?? "").toString().toLowerCase()
      const derivedRole = roleCandidate.includes("doctor") || roleCandidate.includes("physician") || roleCandidate.includes("medical")
        ? "doctor"
        : roleCandidate.includes("ambulance")
        ? "ambulance"
        : "doctor"

      const token = data?.token ?? data?.access_token ?? data?.data?.token ?? data?.data?.access_token

      localStorage.setItem("userType", derivedRole)
      localStorage.setItem("userId", doctorCredentials.email)
      if (token) localStorage.setItem("authToken", String(token))
      router.push("/dashboard")
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unable to login"
      setError(msg)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-6xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="p-3 bg-primary rounded-full">
              <Heart className="h-8 w-8 text-primary-foreground" />
            </div>
            <h1 className="text-4xl font-bold text-foreground">Emergency Medical System</h1>
          </div>
          <p className="text-muted-foreground text-lg">Secure access for emergency response teams</p>
        </div>

        {/* Login Cards */}
        <div className="grid md:grid-cols-2 gap-8">
          {/* Ambulance Login */}
          <Card className="border-2 hover:border-primary/50 transition-colors">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto p-4 bg-primary/10 rounded-full w-fit mb-4">
                <Ambulance className="h-12 w-12 text-primary" />
              </div>
              <CardTitle className="text-2xl text-foreground">Ambulance Team</CardTitle>
              <CardDescription className="text-base">
                Access emergency dispatch and patient transport coordination
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAmbulanceLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="ambulance-email" className="text-sm font-medium">
                    Email Address
                  </Label>
                  <Input
                    id="ambulance-email"
                    type="email"
                    placeholder="Enter your email"
                    value={ambulanceCredentials.email}
                    onChange={(e) => setAmbulanceCredentials((prev) => ({ ...prev, email: e.target.value }))}
                    className="h-11"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ambulance-password" className="text-sm font-medium">
                    Password
                  </Label>
                  <Input
                    id="ambulance-password"
                    type="password"
                    placeholder="Enter your password"
                    value={ambulanceCredentials.password}
                    onChange={(e) => setAmbulanceCredentials((prev) => ({ ...prev, password: e.target.value }))}
                    className="h-11"
                    required
                  />
                </div>
                <Button type="submit" className="w-full h-11 text-base font-medium">
                  <Shield className="mr-2 h-4 w-4" />
                  Access Ambulance Dashboard
                </Button>
                {error && (
                  <p className="text-sm text-destructive pt-2" role="alert">{error}</p>
                )}
              </form>
            </CardContent>
          </Card>

          {/* Doctor Login */}
          <Card className="border-2 hover:border-primary/50 transition-colors">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto p-4 bg-accent/10 rounded-full w-fit mb-4">
                <Stethoscope className="h-12 w-12 text-accent" />
              </div>
              <CardTitle className="text-2xl text-foreground">Medical Doctor</CardTitle>
              <CardDescription className="text-base">
                Access patient records and emergency medical coordination
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleDoctorLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="doctor-email" className="text-sm font-medium">
                    Email Address
                  </Label>
                  <Input
                    id="doctor-email"
                    type="email"
                    placeholder="Enter your email"
                    value={doctorCredentials.email}
                    onChange={(e) => setDoctorCredentials((prev) => ({ ...prev, email: e.target.value }))}
                    className="h-11"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="doctor-password" className="text-sm font-medium">
                    Password
                  </Label>
                  <Input
                    id="doctor-password"
                    type="password"
                    placeholder="Enter your password"
                    value={doctorCredentials.password}
                    onChange={(e) => setDoctorCredentials((prev) => ({ ...prev, password: e.target.value }))}
                    className="h-11"
                    required
                  />
                </div>
                <Button type="submit" className="w-full h-11 text-base font-medium bg-accent hover:bg-accent/90">
                  <Stethoscope className="mr-2 h-4 w-4" />
                  Access Medical Dashboard
                </Button>
                {error && (
                  <p className="text-sm text-destructive pt-2" role="alert">{error}</p>
                )}
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-sm text-muted-foreground">
          <p>
            Emergency hotline: <span className="font-semibold text-destructive">911</span>
          </p>
          <p className="mt-1">For technical support, contact IT department</p>
        </div>
      </div>
    </div>
  )
}
