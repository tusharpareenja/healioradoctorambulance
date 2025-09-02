import { io, type Socket } from "socket.io-client"

export type UserRole = "doctor" | "ambulance" | "hospital" | string

export interface ConnectOptions {
  token: string
  role: UserRole
  serverUrl?: string
}

export function createSocket({ token, role, serverUrl = "http://127.0.0.1:8000" }: ConnectOptions): Socket {
  const socket = io(serverUrl, {
    transports: ["websocket"],
    query: {
      role,
      token,
    },
  })

  return socket
}

export interface AssignPayload {
  patient_id: string
  hospital_id: number
  doctor_id: number
  ambulance_id: number
  doctor_credential_id?: number
  ambulance_credential_id?: number
  case_details: Record<string, unknown>
}

export function emitGetAvailableDoctors(socket: Socket, hospitalId: number) {
  socket.emit("get_available_doctors", { hospital_id: hospitalId })
}

export function emitGetAvailableAmbulances(socket: Socket, hospitalId: number) {
  socket.emit("get_available_ambulances", { hospital_id: hospitalId })
}

export function emitAssignDoctorAndAmbulance(socket: Socket, payload: AssignPayload) {
  socket.emit("assign_doctor_and_ambulance", payload)
}
