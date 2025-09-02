"use client"

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import {
  Phone,
  MapPin,
  Clock,
  User,
  AlertTriangle,
  Ambulance,
  Stethoscope,
  LogOut,
  RefreshCw,
  Activity,
  Users,
  Timer,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { mockSOSCalls, emergencyStats, type SOSCall } from "@/lib/mock-data"
import type { UserRole } from "@/lib/socket"
import { toast } from "sonner"

export default function Dashboard() {
  const [userType, setUserType] = useState<string>("")
  const [userId, setUserId] = useState<string>("")
  const [sosCall, setSOSCalls] = useState<SOSCall[]>(mockSOSCalls)
  const [socketConnected, setSocketConnected] = useState<boolean>(false)
  const router = useRouter()
  const socketRef = useRef<any>(null)

  useEffect(() => {
    const type = localStorage.getItem("userType")
    const id = localStorage.getItem("userId")

    if (!type || !id) {
      router.push("/")
      return
    }

    setUserType(type)
    setUserId(id)
  }, [router])

  useEffect(() => {
    const token = localStorage.getItem("authToken") || ""
    if (!token) {
      router.push("/")
      return
    }

    let aborted = false

    async function initUserAndSocket() {
      try {
        const res = await fetch("http://127.0.0.1:8000/api/v1/users/credential/me", {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) {
          throw new Error("Failed to fetch current user")
        }
        const data = await res.json().catch(() => ({})) as Record<string, any>

        if (aborted) return

        const roleCandidate: string = (
          data?.role ?? data?.user?.role ?? data?.data?.user?.role ?? data?.user_type ?? data?.type ?? ""
        )
          .toString()
          .toLowerCase()

        const derivedRole: UserRole = roleCandidate.includes("doctor") || roleCandidate.includes("physician")
          ? "doctor"
          : roleCandidate.includes("ambulance")
          ? "ambulance"
          : (localStorage.getItem("userType") as UserRole) || "doctor"

        const idCandidate: string = (
          data?.id ?? data?.user?.id ?? data?.data?.user?.id ?? data?.email ?? data?.user?.email ?? data?.username ?? ""
        )
          .toString()

        setUserType(derivedRole)
        setUserId(idCandidate || localStorage.getItem("userId") || "")

        localStorage.setItem("userType", derivedRole)
        if (idCandidate) localStorage.setItem("userId", idCandidate)

        // Connect socket
        const { createSocket } = await import("@/lib/socket")
        const socket = createSocket({ token, role: derivedRole })
        socketRef.current = socket

        socket.on("connect", () => {
          console.log("socket connected", socket.id)
          setSocketConnected(true)
        })
        socket.on("disconnect", () => setSocketConnected(false))
        socket.on("connect_error", () => setSocketConnected(false))

        // Optional listeners as per docs
        socket.on("available_doctors", (payload: unknown) => {
          console.log("available_doctors", payload)
        })
        socket.on("available_ambulances", (payload: unknown) => {
          console.log("available_ambulances", payload)
        })
        socket.on("assignment_success", (payload: unknown) => {
          console.log("assignment_success", payload)
          toast.success("Assignment successful!", {
            description: "Doctor and ambulance have been assigned successfully."
          })
        })
        socket.on("assignment_error", (payload: unknown) => {
          console.error("assignment_error", payload)
          toast.error("Assignment failed!", {
            description: "Failed to assign doctor and ambulance. Please try again."
          })
        })
        socket.on("doctor_ambulance_assigned", (payload: unknown) => {
          console.log("doctor_ambulance_assigned", payload)
          toast.success("Assignment confirmed!", {
            description: "Doctor and ambulance have been assigned to your case."
          })
        })

        // Added role-specific listeners
        socket.on("doctor_case_assigned", (payload: any) => {
          console.log("doctor_case_assigned", payload)
          toast.success("New case assigned", {
            description: `Patient ${payload.patient_id} assigned from hospital ${payload.hospital_id}`,
          })
        })

        socket.on("ambulance_case_assigned", (payload: any) => {
          console.log("ambulance_case_assigned", payload)
          toast.success("New ambulance assignment", {
            description: `Patient ${payload.patient_id} from hospital ${payload.hospital_id}`,
          })
        })
        
        // SOS Request listener
        socket.on("sos_request", (payload: any) => {
          console.log("New SOS request received:", payload)
          toast.error("🚨 NEW SOS REQUEST!", {
            description: `${payload.patient_name || "Patient"} - ${payload.emergency_type || "Emergency"} at ${payload.location || "Unknown location"}`,
            duration: 10000,
            action: {
              label: "View Details",
              onClick: () => {
                // Add new SOS call to the list
                const newSOSCall: SOSCall = {
                  id: payload.id || `SOS-${Date.now()}`,
                  patientName: payload.patient_name || "Unknown Patient",
                  age: payload.age || 0,
                  gender: payload.gender || "Unknown",
                  address: payload.location || "Unknown location",
                  phoneNumber: payload.phone || "No phone",
                  emergencyType: payload.emergency_type || "Emergency",
                  severity: payload.severity || "High",
                  timestamp: new Date().toLocaleString(),
                  status: "Pending",
                  description: payload.description || "Emergency situation requiring immediate attention",
                  medicalHistory: payload.medical_history || []
                }
                setSOSCalls(prev => [newSOSCall, ...prev])
              }
            }
          })
        })
      } catch {
        router.push("/")
      }
    }

    initUserAndSocket()

    return () => {
      aborted = true
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
      }
    }
  }, [router])

  const handleLogout = () => {
    localStorage.removeItem("userType")
    localStorage.removeItem("userId")
    router.push("/")
  }

  const handleDispatch = (callId: string) => {
    setSOSCalls((prev) => prev.map((call) => (call.id === callId ? { ...call, status: "Dispatched" as const } : call)))
  }

  const handleEnRoute = (callId: string) => {
    setSOSCalls((prev) => prev.map((call) => (call.id === callId ? { ...call, status: "En Route" as const } : call)))
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "Critical":
        return "bg-destructive text-destructive-foreground"
      case "High":
        return "bg-orange-500 text-white"
      case "Medium":
        return "bg-yellow-500 text-white"
      case "Low":
        return "bg-green-500 text-white"
      default:
        return "bg-secondary text-secondary-foreground"
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Pending":
        return "bg-red-100 text-red-800 border-red-200"
      case "Dispatched":
        return "bg-blue-100 text-blue-800 border-blue-200"
      case "En Route":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "Completed":
        return "bg-green-100 text-green-800 border-green-200"
      default:
        return "bg-secondary text-secondary-foreground"
    }
  }

  if (!userType) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>
  }

  const activeCalls = sosCall.filter((call) => call.status !== "Completed")
  const completedCalls = sosCall.filter((call) => call.status === "Completed")

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-primary rounded-lg">
              {userType === "ambulance" ? (
                <Ambulance className="h-6 w-6 text-primary-foreground" />
              ) : (
                <Stethoscope className="h-6 w-6 text-primary-foreground" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">
                {userType === "ambulance" ? "Ambulance" : "Medical"} Dashboard
              </h1>
              <p className="text-sm text-muted-foreground">Logged in as: {userId}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => {
                // Simulate SOS request for testing
                const testSOS = {
                  id: `SOS-TEST-${Date.now()}`,
                  patient_name: "Test Patient",
                  age: 35,
                  gender: "Male",
                  location: "123 Test Street",
                  phone: "+1234567890",
                  emergency_type: "Cardiac Emergency",
                  severity: "Critical",
                  description: "Test emergency situation"
                }
                // Trigger the same logic as socket event
                toast.error("🚨 NEW SOS REQUEST!", {
                  description: `${testSOS.patient_name} - ${testSOS.emergency_type} at ${testSOS.location}`,
                  duration: 10000,
                  action: {
                    label: "View Details",
                    onClick: () => {
                      const newSOSCall: SOSCall = {
                        id: testSOS.id,
                        patientName: testSOS.patient_name,
                        age: testSOS.age,
                        gender: testSOS.gender,
                        address: testSOS.location,
                        phoneNumber: testSOS.phone,
                        emergencyType: testSOS.emergency_type,
                        severity: testSOS.severity as any,
                        timestamp: new Date().toLocaleString(),
                        status: "Pending",
                        description: testSOS.description,
                        medicalHistory: []
                      }
                      setSOSCalls(prev => [newSOSCall, ...prev])
                    }
                  }
                })
              }}
            >
              Test SOS
            </Button>
            <div className="flex items-center gap-2 text-sm">
              <span
                className={`inline-block h-2.5 w-2.5 rounded-full ${socketConnected ? "bg-green-500" : "bg-gray-400"}`}
                aria-label={socketConnected ? "Live connection" : "Offline"}
                title={socketConnected ? "Connected" : "Disconnected"}
              />
              <span className="text-muted-foreground">{socketConnected ? "Live" : "Offline"}</span>
            </div>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-destructive" />
                <div>
                  <p className="text-sm font-medium">Active Calls</p>
                  <p className="text-2xl font-bold text-destructive">{activeCalls.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
                <div>
                  <p className="text-sm font-medium">Critical Cases</p>
                  <p className="text-2xl font-bold text-orange-500">{emergencyStats.criticalCalls}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Timer className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-medium">Avg Response</p>
                  <p className="text-2xl font-bold text-primary">{emergencyStats.averageResponseTime}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-accent" />
                <div>
                  <p className="text-sm font-medium">Units Available</p>
                  <p className="text-2xl font-bold text-accent">{emergencyStats.unitsAvailable}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* SOS Calls Summary Box */}
        <Card className="mb-6 border-l-4 border-l-red-500 bg-red-50/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-red-100 rounded-full">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-foreground">Live SOS Calls</h2>
                  <p className="text-muted-foreground">
                    {activeCalls.length} active emergency calls requiring immediate attention
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-red-600">{activeCalls.length}</div>
                <div className="text-sm text-muted-foreground">Active Calls</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="mb-6">
          <h2 className="text-xl font-semibold text-foreground mb-2">Active SOS Calls</h2>
          <p className="text-muted-foreground">{activeCalls.length} active emergency calls requiring attention</p>
        </div>

        {/* SOS Calls Grid */}
        <div className="grid gap-6">
          {activeCalls.map((call) => (
            <Card key={call.id} className="border-l-4 border-l-primary">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12">
                      <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                        {call.patientName
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg">{call.patientName}</CardTitle>
                      <CardDescription className="flex items-center gap-4 mt-1">
                        <span>
                          {call.age} years old, {call.gender}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {call.id}
                        </Badge>
                        {call.assignedUnit && (
                          <Badge variant="secondary" className="text-xs">
                            {call.assignedUnit}
                          </Badge>
                        )}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={getSeverityColor(call.severity)}>{call.severity}</Badge>
                    <Badge variant="outline" className={getStatusColor(call.status)}>
                      {call.status}
                    </Badge>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Emergency Details */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-sm">Emergency Type</p>
                        <p className="text-sm text-muted-foreground">{call.emergencyType}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-sm">Location</p>
                        <p className="text-sm text-muted-foreground">{call.address}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <Phone className="h-4 w-4 text-accent mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-sm">Contact</p>
                        <p className="text-sm text-muted-foreground">{call.phoneNumber}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-start gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-sm">Time Reported</p>
                        <p className="text-sm text-muted-foreground">{call.timestamp}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <User className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-sm">Medical History</p>
                        <p className="text-sm text-muted-foreground">
                          {call.medicalHistory?.join(", ") || "No known conditions"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Description */}
                <div>
                  <p className="font-medium text-sm mb-1">Description</p>
                  <p className="text-sm text-muted-foreground">{call.description}</p>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-2">
                  {userType === "ambulance" && call.status === "Pending" && (
                    <Button onClick={() => handleDispatch(call.id)} className="flex-1">
                      <Ambulance className="h-4 w-4 mr-2" />
                      Dispatch Ambulance
                    </Button>
                  )}
                  {userType === "ambulance" && call.status === "Dispatched" && (
                    <Button onClick={() => handleEnRoute(call.id)} variant="secondary" className="flex-1">
                      En Route to Location
                    </Button>
                  )}
                  {userType === "doctor" && (
                    <Button variant="outline" className="flex-1 bg-transparent">
                      <Stethoscope className="h-4 w-4 mr-2" />
                      Review Medical Details
                    </Button>
                  )}
                  <Button variant="outline">
                    <Phone className="h-4 w-4 mr-2" />
                    Call Patient
                  </Button>
                  <Button variant="outline">
                    <MapPin className="h-4 w-4 mr-2" />
                    View Map
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {completedCalls.length > 0 && (
          <div className="mt-12">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-foreground mb-2">Recently Completed</h2>
              <p className="text-muted-foreground">{completedCalls.length} calls completed today</p>
            </div>

            <div className="grid gap-4">
              {completedCalls.slice(0, 3).map((call) => (
                <Card key={call.id} className="border-l-4 border-l-green-500 opacity-75">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-green-100 text-green-700 text-sm">
                            {call.patientName
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{call.patientName}</p>
                          <p className="text-sm text-muted-foreground">{call.emergencyType}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-green-100 text-green-800">Completed</Badge>
                        {call.responseTime && (
                          <Badge variant="outline" className="text-xs">
                            {call.responseTime}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
