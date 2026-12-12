"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import AsteroidBeltPlanet from "@/components/ui/asteroid-belt-planet"

declare global {
  interface Window {
    pinger?: {
      start: (ip: string, count: number) => Promise<string>
      stop: (id: string) => Promise<void>
      stopAll: () => Promise<void>
      onData: (cb: (data: { id: string; line: string }) => void) => () => void
      onDone: (cb: (data: { id: string; code: number }) => void) => () => void
    }
  }
}

const text3d = {
  color: "#d4d4d4",
  fontWeight: 900,
  textShadow: "0 1px 0 #a3a3a3, 0 2px 0 #8a8a8a, 0 3px 0 #6b6b6b, 0 4px 0 #525252, 0 5px 10px rgba(0,0,0,0.6), 0 0 20px rgba(212,212,212,0.15)",
} as const

const text3dSm = {
  color: "#d4d4d4",
  fontWeight: 700,
  textShadow: "0 1px 0 #a3a3a3, 0 2px 0 #6b6b6b, 0 3px 5px rgba(0,0,0,0.5), 0 0 10px rgba(212,212,212,0.1)",
} as const

export default function Home() {
  const [ip, setIp] = useState("")
  const [log, setLog] = useState<string[]>([])
  const [pinging, setPinging] = useState(false)
  const [status, setStatus] = useState("Listo para hacer ping")
  const pingId = useRef<string | null>(null)
  const logRef = useRef<HTMLDivElement>(null)

  const scrollBottom = useCallback(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight
    }
  }, [])

  useEffect(() => {
    if (!window.pinger) return

    const offData = window.pinger.onData((data) => {
      if (data.id === pingId.current) {
        const lines = data.line.split(/\r?\n/).filter((l) => l.trim())
        setLog((prev) => [...prev, ...lines])
        setTimeout(scrollBottom, 50)
      }
    })

    const offDone = window.pinger.onDone((data) => {
      if (data.id === pingId.current) {
        setPinging(false)
        setStatus(data.code === 0 ? "Ping completado" : "Ping terminado")
        pingId.current = null
      }
    })

    return () => {
      offData()
      offDone()
    }
  }, [scrollBottom])

  const handlePing = async () => {
    if (!window.pinger) {
      setLog(["Error: ejecuta la app desde el instalador, no desde el navegador."])
      return
    }

    if (pinging) {
      if (pingId.current) {
        await window.pinger.stop(pingId.current)
      }
      setPinging(false)
      setStatus("Ping detenido")
      pingId.current = null
      return
    }

    const target = ip.trim()
    if (!target) {
      setStatus("Ingresa una IP o dominio")
      return
    }

    setLog([])
    setPinging(true)
    setStatus(`Haciendo ping a ${target}...`)
    pingId.current = await window.pinger.start(target, 10)
  }

  return (
    <div className="relative w-full h-screen">
      <AsteroidBeltPlanet
        height="100vh"
        params={{
          center: [0.65, 0.45],
          size: 0.8,
          stipple: "none",
          exposure: 0.9,
          rocks: 4000,
          speed: 0.6,
        }}
      >
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="pointer-events-auto w-full max-w-md mx-4 flex flex-col gap-3">
            <div className="text-center mb-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="./mimikyu.jpg"
                alt="Mimikyu"
                className="w-20 h-20 mx-auto mb-2 rounded-full border-2 border-neutral-400/50 shadow-lg shadow-neutral-500/30"
                style={{ imageRendering: "auto", objectFit: "cover" }}
              />
              <h1
                className="text-4xl font-mono tracking-tight"
                style={text3d}
              >
                IP Pinger
              </h1>
              <p
                className="text-xs font-mono mt-1 tracking-[0.3em] uppercase"
                style={text3dSm}
              >
                Network Tool
              </p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={ip}
                onChange={(e) => setIp(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handlePing()}
                placeholder="IP o dominio (ej: 8.8.8.8)"
                className="flex-1 px-4 py-3 rounded-xl bg-black/70 backdrop-blur-xl border-2 border-neutral-500/30 font-mono text-sm placeholder:text-neutral-500/50 outline-none focus:border-neutral-400/60 transition-all"
                style={{ ...text3dSm, fontSize: "0.875rem" }}
              />
              <button
                onClick={handlePing}
                className={`px-8 py-3 rounded-xl font-mono text-sm transition-all duration-200 cursor-pointer hover:scale-125 active:scale-90 ${
                  pinging
                    ? "bg-red-500 hover:bg-red-400 border-2 border-red-400/50 shadow-lg shadow-red-500/30"
                    : "bg-neutral-300 hover:bg-neutral-200 border-2 border-neutral-200/50 shadow-lg shadow-neutral-400/30"
                } backdrop-blur-xl`}
                style={{ color: pinging ? "#fff" : "#000", fontWeight: 800, textShadow: "none" }}
              >
                {pinging ? "STOP" : "PING"}
              </button>
            </div>

            <div className="flex items-center gap-2 px-1">
              <div
                className={`w-2.5 h-2.5 rounded-full ${
                  pinging ? "bg-neutral-300 animate-pulse shadow-md shadow-neutral-300/50" : "bg-neutral-500/25"
                }`}
              />
              <span className="text-xs font-mono" style={text3dSm}>{status}</span>
            </div>

            <div
              ref={logRef}
              className="h-56 rounded-xl bg-black/70 backdrop-blur-xl border-2 border-neutral-500/20 overflow-y-auto p-4 font-mono text-xs leading-relaxed"
            >
              {log.length === 0 ? (
                <span style={{ ...text3dSm, opacity: 0.4 }}>
                  Los resultados del ping aparecerán aquí...
                </span>
              ) : (
                log.map((line, i) => (
                  <div
                    key={i}
                    style={
                      line.includes("agotado") || line.includes("timed out") || line.includes("unreachable")
                        ? { color: "#ef5350", fontWeight: 700, textShadow: "0 1px 0 #b71c1c, 0 2px 4px rgba(0,0,0,0.5)" }
                        : text3dSm
                    }
                  >
                    {line}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </AsteroidBeltPlanet>
    </div>
  )
}
