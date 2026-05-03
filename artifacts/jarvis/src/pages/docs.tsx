import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  MessageSquare,
  Monitor,
  FolderOpen,
  Gamepad2,
  TrendingUp,
  Mic,
  Camera,
  Wifi,
  ShoppingCart,
  Printer,
  Cpu,
  Radio,
  Zap,
  AlertTriangle,
  Terminal,
  BookOpen,
} from "lucide-react";

type Section = {
  id: string;
  title: string;
  icon: React.ElementType;
  content: React.ReactNode;
};

function Collapsible({ title, icon: Icon, children, defaultOpen = false }: { title: string; icon: React.ElementType; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-primary/20 mb-4">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 p-4 text-left hover:bg-primary/5 transition-colors"
      >
        <Icon className="w-5 h-5 text-primary shrink-0" />
        <span className="font-mono tracking-widest text-sm text-primary uppercase flex-1">{title}</span>
        {open ? <ChevronDown className="w-4 h-4 text-primary/50" /> : <ChevronRight className="w-4 h-4 text-primary/50" />}
      </button>
      {open && <div className="px-6 pb-6 pt-2 border-t border-primary/10">{children}</div>}
    </div>
  );
}

function H3({ children }: { children: React.ReactNode }) {
  return <h3 className="font-mono tracking-wider text-primary text-xs uppercase mb-2 mt-5 first:mt-0">{children}</h3>;
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-primary/70 leading-relaxed mb-3">{children}</p>;
}

function Code({ children }: { children: React.ReactNode }) {
  return <code className="bg-primary/10 border border-primary/20 text-primary text-xs px-2 py-0.5 font-mono rounded-none">{children}</code>;
}

function CodeBlock({ children }: { children: React.ReactNode }) {
  return (
    <pre className="bg-black/40 border border-primary/20 text-primary/80 text-xs font-mono p-4 overflow-x-auto mb-3 leading-relaxed whitespace-pre-wrap">
      {children}
    </pre>
  );
}

function Ul({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="mb-3 space-y-1">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2 text-sm text-primary/70">
          <span className="text-primary shrink-0 mt-0.5">›</span>
          <span className="leading-relaxed">{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Table({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto mb-4">
      <table className="w-full text-xs font-mono border border-primary/20">
        <thead>
          <tr className="bg-primary/10">
            {headers.map((h, i) => (
              <th key={i} className="text-left text-primary tracking-widest px-3 py-2 border-b border-primary/20">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-primary/10 hover:bg-primary/5">
              {row.map((cell, j) => (
                <td key={j} className="text-primary/70 px-3 py-2">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Warning({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-3 border border-yellow-500/30 bg-yellow-500/5 p-3 mb-3">
      <AlertTriangle className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
      <span className="text-xs text-yellow-300/80 leading-relaxed">{children}</span>
    </div>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-3 border border-primary/30 bg-primary/5 p-3 mb-3">
      <span className="text-primary text-xs shrink-0 mt-0.5 font-mono">NOTE</span>
      <span className="text-xs text-primary/70 leading-relaxed">{children}</span>
    </div>
  );
}

export default function DocsPage() {
  const [activeSection, setActiveSection] = useState("overview");

  const sections: Section[] = [
    {
      id: "overview",
      title: "Overview",
      icon: BookOpen,
      content: (
        <div>
          <P>JARVIS is a self-hosted AI command center built for Raspberry Pi 5 (8GB). It runs entirely on your local network — no cloud required. You interact with it from any browser on your network (Windows, Mac, Android, iOS) and it proxies all AI inference through Ollama running on the Pi itself.</P>
          <H3>Core capabilities</H3>
          <Ul items={[
            "AI Chat via voice or text — streamed responses from Gemma (or any Ollama model)",
            "Camera vision analysis — capture a frame and ask JARVIS what it sees",
            "System Monitor — live CPU, RAM, disk, temperature, and uptime",
            "File Server — browse, upload, download, and delete files on the Pi remotely",
            "RC / Drone Control — send movement commands from the browser to your vehicle via GPIO",
            "Market Intelligence — stock quotes + Gemma-powered analysis briefs (read-only, no auto-trading)",
          ]} />
          <H3>Architecture</H3>
          <P>Two services run on the Pi:</P>
          <Ul items={[
            "API Server (Express 5) — port 8080, serves all /api routes",
            "Frontend (React + Vite) — port 5173, serves the browser UI",
            "A reverse proxy routes both under a single domain so you only access one URL",
          ]} />
          <H3>Ollama models</H3>
          <P>JARVIS defaults to <Code>gemma3</Code>. You can pull any multimodal model that supports vision:</P>
          <CodeBlock>{`ollama pull gemma3          # default, fast, good quality
ollama pull gemma3:12b     # higher quality, needs more RAM
ollama pull llava          # alternative vision model
ollama pull mistral        # text-only, very fast`}</CodeBlock>
          <P>Switch models at runtime using the model selector in the top-right of the JARVIS chat interface.</P>
        </div>
      ),
    },
    {
      id: "jarvis-chat",
      title: "JARVIS — AI Chat",
      icon: MessageSquare,
      content: (
        <div>
          <H3>Text input</H3>
          <P>Type any message in the "COMMAND OVERRIDE" input bar and press Enter or click the send button. Responses stream character-by-character from the Ollama model running on the Pi.</P>

          <H3>Voice input (microphone)</H3>
          <Ul items={[
            "Click the circular mic button at the bottom left to start listening",
            "Speak your command clearly — JARVIS uses the Web Speech API (built into Chrome/Edge/Safari)",
            "When you stop speaking, the transcribed text populates the input automatically and sends",
            "Works best in Chrome or Edge; Firefox has limited Web Speech support",
          ]} />
          <Warning>Microphone access requires HTTPS or localhost. If accessing JARVIS from another device on your network, configure your router or a reverse proxy (e.g. Caddy or Nginx) with a self-signed TLS cert, or use a local DNS hostname.</Warning>

          <H3>Voice output (text-to-speech)</H3>
          <Ul items={[
            "Click the speaker icon in the top-right header to toggle TTS on/off",
            "When enabled, JARVIS reads every AI response aloud using the browser's SpeechSynthesis API",
            "Voice and speed are controlled by your OS/browser voice settings",
          ]} />

          <H3>Conversation history</H3>
          <P>Past messages are shown in the scrollable center panel. The full conversation is sent to the model on each turn so JARVIS maintains context. Very long conversations may exceed the model's context window — start a new session by refreshing the page.</P>

          <H3>Camera — Visual Analysis</H3>
          <Ul items={[
            "The OPTICAL SENSOR FEED panel on the right shows your Pi camera or USB webcam live",
            "Click RUN VISUAL ANALYSIS to capture a still frame and send it to the model",
            "A focus-area picker appears — choose the type of analysis you want (coding, ML, general, etc.)",
            "The frame is base64-encoded and included in the chat message to the multimodal model",
          ]} />
          <Warning>Camera access requires HTTPS or localhost — same constraint as the microphone. Gemma3 supports vision natively. If your model is text-only (e.g. mistral), visual analysis will be ignored by the model.</Warning>

          <H3>Changing the model</H3>
          <P>Use the MODEL selector in the top-right header. The dropdown lists all models currently available in Ollama on the Pi. Pull new models via SSH with <Code>ollama pull &lt;model&gt;</Code>.</P>
        </div>
      ),
    },
    {
      id: "system",
      title: "System Monitor",
      icon: Monitor,
      content: (
        <div>
          <P>The System Monitor page polls <Code>GET /api/system/stats</Code> every 5 seconds and displays live telemetry from the Pi.</P>
          <H3>Cards explained</H3>
          <Table
            headers={["Card", "What it shows", "Notes"]}
            rows={[
              ["PROCESSOR", "CPU model, core count, usage %", "Usage is calculated from /proc CPU tick deltas"],
              ["MEMORY", "Total, used, free RAM in GB/MB", "Includes all system RAM including buffers"],
              ["STORAGE", "Total, used, free disk on /", "Reads from df -k /"],
              ["THERMALS", "CPU temperature in °C", "Reads /sys/class/thermal/thermal_zone0/temp — shows N/A on non-Pi"],
              ["UPTIME", "System uptime formatted", "Days, hours, minutes, seconds"],
              ["HOSTNAME / PLATFORM", "Pi hostname, OS platform, load averages", "Load avg: 1min / 5min / 15min"],
            ]}
          />
          <H3>Understanding load average</H3>
          <Ul items={[
            "Load avg represents the average number of processes waiting for CPU time",
            "On an 8-core Pi 5, values up to 8.0 are normal under heavy load",
            "Values consistently above the core count (e.g. > 4 on a 4-core Pi 4) indicate saturation",
            "Ollama inference will spike the load significantly — this is expected",
          ]} />
          <H3>Temperature ranges</H3>
          <Table
            headers={["Temperature", "Status", "Action"]}
            rows={[
              ["< 60°C", "Normal", "No action needed"],
              ["60–80°C", "Warm", "Ensure the Pi has a heatsink and airflow"],
              ["> 80°C", "Hot — throttling likely", "Add active cooling (fan), reduce clock speeds"],
              ["> 85°C", "Critical", "Pi will throttle or shut down"],
            ]}
          />
          <H3>Pi 5 cooling recommendations</H3>
          <Ul items={[
            "Official Raspberry Pi 5 Active Cooler (~$5) is highly recommended",
            "Or use any 40x40mm 5V fan mounted to the GPIO header",
            "A large heatsink alone is usually sufficient for light workloads",
            "When running Ollama continuously, active cooling is essential",
          ]} />
        </div>
      ),
    },
    {
      id: "files",
      title: "File Server",
      icon: FolderOpen,
      content: (
        <div>
          <P>The File Server lets you browse, upload, download, and delete files on the Pi from any browser on your network. The root directory defaults to <Code>$HOME</Code> on the Pi and can be changed via the <Code>FILE_ROOT</Code> environment variable.</P>

          <H3>Browsing</H3>
          <Ul items={[
            "Click any folder to navigate into it",
            "The breadcrumb bar at the top shows your current path",
            "Click any breadcrumb segment to jump back up to that directory",
            "Folders are always listed before files, both sorted alphabetically",
          ]} />

          <H3>Uploading files</H3>
          <Ul items={[
            "Navigate to the target folder first",
            "Click the UPLOAD button in the top-right",
            "Select one or more files from your device",
            "Files upload via multipart form to /api/files/upload and land in the current directory",
            "Max upload size is 500 MB per file",
          ]} />

          <H3>Downloading files</H3>
          <Ul items={[
            "Click the download icon on any file card",
            "The browser will prompt you to save the file",
            "Served via Express res.download() — all file types supported",
          ]} />

          <H3>Deleting files</H3>
          <Ul items={[
            "Click the trash/delete icon on a file or empty folder card",
            "You'll see a confirmation prompt before deletion",
            "Non-empty directories cannot be deleted from the UI (safety measure)",
          ]} />

          <H3>Configuring the root directory</H3>
          <P>Set the <Code>FILE_ROOT</Code> environment variable before starting the API server to change what directory is served as root:</P>
          <CodeBlock>{`# In your shell or .env file:
export FILE_ROOT=/home/pi/shared

# Or in the workflow command:
FILE_ROOT=/media/usb pnpm --filter @workspace/api-server run dev`}</CodeBlock>
          <Warning>Security: The file server prevents path traversal (accessing files outside FILE_ROOT) but has no authentication. Only expose JARVIS on trusted networks or behind a VPN. Do not expose it directly to the internet.</Warning>
        </div>
      ),
    },
    {
      id: "controls",
      title: "RC / Drone Controls",
      icon: Gamepad2,
      content: (
        <div>
          <P>The RC Telemetry page lets you control an RC car or drone from your browser. The browser sends direction + speed commands to the API server, which queues them. Your vehicle's onboard script polls the queue and drives the GPIO/PWM outputs.</P>

          <H3>How the control loop works</H3>
          <Ul items={[
            "Browser → POST /api/rc/command (direction, speed, vehicleType)",
            "API server stores the command in an in-memory queue",
            "Vehicle script (Python on the Pi) polls GET /api/rc/queue every 50–100ms",
            "Vehicle script reads commands, drives motors/ESCs via GPIO",
            "Vehicle script calls POST /api/rc/ack to clear the processed commands",
          ]} />

          <H3>Browser controls</H3>
          <Table
            headers={["Mode", "Button / Key", "Command sent"]}
            rows={[
              ["Car", "Up arrow / W", "forward"],
              ["Car", "Down arrow / S", "backward"],
              ["Car", "Left arrow / A", "left"],
              ["Car", "Right arrow / D", "right"],
              ["Drone (right stick)", "W / Up", "forward"],
              ["Drone (right stick)", "S / Down", "backward"],
              ["Drone (right stick)", "A / Left", "left"],
              ["Drone (right stick)", "D / Right", "right"],
              ["Drone (left stick)", "R", "up (altitude)"],
              ["Drone (left stick)", "F", "down (altitude)"],
              ["Drone (left stick)", "Q", "rotate_left (yaw)"],
              ["Drone (left stick)", "E", "rotate_right (yaw)"],
              ["Both", "Space / STOP button", "stop"],
            ]}
          />
          <P>Hold any button to continuously send commands at 150ms intervals. Release to automatically send a stop command.</P>

          <H3>THRUST slider</H3>
          <P>The THRUST slider (0–100%) sets the speed field on every command. 0% = no movement. 100% = full throttle. Start at 40–60% for RC cars and 50% for drones until you verify control response.</P>

          <H3>Vehicle connection status</H3>
          <P>The STATUS indicator turns green (ONLINE) when your vehicle polling script has called <Code>GET /api/rc/queue</Code> within the last 5 seconds. If it shows OFFLINE, your Pi script is not running or not reaching the API server.</P>

          <H3>Vehicle polling script (Python)</H3>
          <P>Put this on the Pi (as a separate process, not inside JARVIS) to relay commands to your GPIO/ESC hardware:</P>
          <CodeBlock>{`#!/usr/bin/env python3
# vehicle_controller.py — runs on the Pi alongside JARVIS
# Install: pip install requests RPi.GPIO

import time
import requests
import RPi.GPIO as GPIO

API_BASE = "http://localhost/api"

# --- Adjust these pins for your wiring ---
MOTOR_FWD_PIN = 17   # Motor A forward
MOTOR_BWD_PIN = 18   # Motor A backward
STEER_LEFT_PIN = 22  # Steering left
STEER_RIGHT_PIN = 23 # Steering right

GPIO.setmode(GPIO.BCM)
GPIO.setup([MOTOR_FWD_PIN, MOTOR_BWD_PIN, STEER_LEFT_PIN, STEER_RIGHT_PIN], GPIO.OUT, initial=GPIO.LOW)

def stop_all():
    GPIO.output([MOTOR_FWD_PIN, MOTOR_BWD_PIN, STEER_LEFT_PIN, STEER_RIGHT_PIN], GPIO.LOW)

def execute(direction, speed):
    stop_all()
    duty = speed / 100.0
    print(f"CMD: {direction} @ {speed}%")
    if direction == "forward":
        GPIO.output(MOTOR_FWD_PIN, GPIO.HIGH)
    elif direction == "backward":
        GPIO.output(MOTOR_BWD_PIN, GPIO.HIGH)
    elif direction == "left":
        GPIO.output(STEER_LEFT_PIN, GPIO.HIGH)
    elif direction == "right":
        GPIO.output(STEER_RIGHT_PIN, GPIO.HIGH)
    elif direction == "stop":
        stop_all()

while True:
    try:
        r = requests.get(f"{API_BASE}/rc/queue", timeout=1)
        cmds = r.json().get("commands", [])
        if cmds:
            cmd = cmds[-1]  # use most recent command
            execute(cmd["direction"], cmd["speed"])
            requests.post(f"{API_BASE}/rc/ack", timeout=1)
        else:
            stop_all()
    except Exception as e:
        print(f"Error: {e}")
        stop_all()
    time.sleep(0.08)  # ~12 Hz poll rate`}</CodeBlock>
          <Note>For PWM speed control (variable speed) replace GPIO.output with pwm.ChangeDutyCycle(speed). See the L298N or ESC sections below for wiring details.</Note>
        </div>
      ),
    },
    {
      id: "buying-rc",
      title: "RC Car — What to Buy",
      icon: ShoppingCart,
      content: (
        <div>
          <P>This guide covers building or modifying an RC car to be controlled by the Pi via JARVIS. Two approaches: buy a cheap hobby RC car and hack it, or build from scratch with a chassis kit.</P>

          <H3>Option A — Hack a ready-made RC car (easiest)</H3>
          <P>Buy any 1:10 or 1:12 scale brushed RC car with an exposed circuit board, remove the original receiver, and wire the Pi GPIO to the H-bridge instead.</P>
          <Table
            headers={["Item", "What to look for", "Approx. price"]}
            rows={[
              ["RC car base", "WLToys 144001, 12428, or any brushed truck with exposed PCB", "$30–$60"],
              ["L298N motor driver", "Dual H-bridge, handles 2A per channel, 5–35V", "$3–$6"],
              ["Servo (steering)", "Standard SG90 or MG90S metal gear servo", "$3–$8"],
              ["LiPo battery", "7.4V 2S 2000–3000mAh with XT60 connector", "$12–$20"],
              ["LiPo charger", "IMAX B6 or similar balance charger", "$15–$25"],
              ["Buck converter", "LM2596 step-down to power Pi from LiPo (5V 3A output)", "$3–$5"],
              ["Jumper wires", "Male-to-female 20cm Dupont wires", "$3"],
            ]}
          />

          <H3>Option B — Chassis kit (more customizable)</H3>
          <Table
            headers={["Item", "Recommended", "Approx. price"]}
            rows={[
              ["4WD chassis kit", "Smart Robot Car Chassis Kit (acrylic or metal)", "$15–$25"],
              ["DC gear motors", "TT motors 3–6V, 200 RPM (x4 for 4WD)", "Included or $2 each"],
              ["Motor driver", "L298N or TB6612FNG for quieter operation", "$3–$8"],
              ["Wheels", "65mm rubber wheels matching TT motor hubs", "Included or $5"],
              ["Power bank / LiPo", "5V 2A USB pack for Pi, separate 7.4V for motors", "$10–$20"],
              ["Chassis standoffs", "M3 x 10mm brass standoffs and M3 screws", "$3"],
            ]}
          />

          <H3>L298N wiring to Raspberry Pi 5</H3>
          <CodeBlock>{`L298N       Pi GPIO (BCM)     Function
------      -------------     --------
IN1    →    GPIO 17           Motor A direction 1
IN2    →    GPIO 18           Motor A direction 2
IN3    →    GPIO 22           Motor B direction 1
IN4    →    GPIO 23           Motor B direction 2
ENA    →    GPIO 25 (PWM)     Motor A speed (PWM)
ENB    →    GPIO 24 (PWM)     Motor B speed (PWM)
GND    →    Pi GND            Common ground
+5V    →    Pi 5V             Logic supply (or from LiPo regulator)
+12V   →    LiPo positive     Motor supply (7.4V–12V)

Servo (steering):
Signal →    GPIO 12 (PWM0)    Servo PWM signal
Red    →    5V                Servo power
Brown  →    GND               Ground`}</CodeBlock>

          <H3>3D printable parts for RC car</H3>
          <Ul items={[
            "Camera mount for Pi Camera V2 or V3 — print in Hyper PLA, 0.2mm, 3 walls",
            "Pi 5 enclosure with mounting tab — fits on top of chassis with M3 bolts",
            "Battery tray with XT60 hole cutout — print in 3 walls for rigidity",
            "Antenna mount for future Wi-Fi antenna upgrade",
            "Bumper guard — front bumper with integrated LED mounting points",
          ]} />
        </div>
      ),
    },
    {
      id: "buying-drone",
      title: "Drone — What to Buy",
      icon: Radio,
      content: (
        <div>
          <P>Building a Pi-controlled drone is significantly more complex than an RC car and requires understanding of flight controllers, ESCs, and safety. The Pi runs JARVIS and sends high-level commands; a dedicated flight controller (e.g. Betaflight on an F4/F7 board) handles the real-time stabilization loops.</P>

          <Warning>Drones are regulated in most countries. Check your local CAA/FAA rules before flying. Never fly over people, near airports, or beyond line of sight without proper certification.</Warning>

          <H3>Recommended architecture</H3>
          <P>Pi 5 (JARVIS) → MAVLink/Serial → Flight controller (Betaflight/ArduPilot) → ESCs → Motors</P>
          <P>The Pi does NOT run the PID loops — that is the flight controller's job. Pi sends high-level waypoints or manual override commands via MAVLink or MSP protocol.</P>

          <H3>Components list — 5-inch freestyle / camera drone</H3>
          <Table
            headers={["Component", "Recommended", "Price"]}
            rows={[
              ["Frame", "iFlight Nazgul5 V3 or Diatone Roma F5 5\" frame", "$30–$60"],
              ["Flight controller + ESC stack", "SpeedyBee F405 V3 BLS 50A Stack (FC + 4-in-1 ESC)", "$60–$90"],
              ["Motors", "Emax Eco II 2306 1700kv (5\" props) × 4", "$50–$70"],
              ["Props", "HQProp 5148 3-blade or Gemfan 51433", "$5–$15"],
              ["Battery", "4S (14.8V) 1300–1500mAh 100C LiPo", "$20–$35"],
              ["Battery charger", "ISDT Q6 Plus or SkyRC B6 Neo", "$30–$60"],
              ["Pi Camera", "Raspberry Pi Camera V3 or HQ Camera + 6mm lens", "$25–$60"],
              ["VTX (optional)", "Rush Tank Solo or DJI O3 for HD video", "$20–$200"],
              ["Pi communication link", "UART serial from Pi to FC, or Pi as companion computer via USB", "$0–$5"],
              ["Power distribution", "BEC on the ESC stack outputs 5V to power the Pi", "Included"],
            ]}
          />

          <H3>Companion computer setup (Pi → Flight Controller)</H3>
          <CodeBlock>{`# 1. Connect Pi UART TX/RX to FC UART port (crossover: TX→RX, RX→TX)
# 2. On Pi — install MAVLink proxy:
pip install pymavlink

# 3. Simple command sender via MAVLink
from pymavlink import mavutil
import time

master = mavutil.mavlink_connection('/dev/serial0', baud=115200)
master.wait_heartbeat()
print("Heartbeat from system (system %u component %u)" % (
    master.target_system, master.target_component))

# Send RC override (manual control)
def send_rc(roll=1500, pitch=1500, throttle=1000, yaw=1500):
    master.mav.rc_channels_override_send(
        master.target_system, master.target_component,
        roll, pitch, throttle, yaw, 0, 0, 0, 0)

# Arm the drone
master.arducopter_arm()
time.sleep(2)

# Takeoff to 2m
master.mav.command_long_send(
    master.target_system, master.target_component,
    mavutil.mavlink.MAV_CMD_NAV_TAKEOFF,
    0, 0, 0, 0, 0, 0, 0, 2.0)  # 2 meter altitude`}</CodeBlock>

          <H3>Betaflight MSP (simpler alternative)</H3>
          <P>If using Betaflight, you can use MSP (MultiWii Serial Protocol) instead of MAVLink. The <Code>python-betaflight</Code> library or the <Code>multiwii</Code> Python package can send RC override commands directly:</P>
          <CodeBlock>{`pip install multiwii

from multiwii import MultiWii
import time

board = MultiWii("/dev/serial0")

# Send control values (roll, pitch, yaw, throttle, aux1, aux2, aux3, aux4)
# Range: 1000 (min) to 2000 (max), 1500 = center
board.sendCMD(8, MultiWii.SET_RAW_RC, [1500, 1500, 1500, 1200, 1000, 1000, 1000, 1000])`}</CodeBlock>

          <H3>Integrating with JARVIS RC controls</H3>
          <P>Replace the GPIO calls in the vehicle polling script with MSP/MAVLink calls. Map JARVIS directions to RC channel overrides:</P>
          <Table
            headers={["JARVIS Command", "Roll", "Pitch", "Yaw", "Throttle"]}
            rows={[
              ["forward", "1500", "1700", "1500", "current"],
              ["backward", "1500", "1300", "1500", "current"],
              ["left", "1300", "1500", "1500", "current"],
              ["right", "1700", "1500", "1500", "current"],
              ["up", "1500", "1500", "1500", "+100"],
              ["down", "1500", "1500", "1500", "-100"],
              ["rotate_left", "1500", "1500", "1300", "current"],
              ["rotate_right", "1500", "1500", "1700", "current"],
              ["stop", "1500", "1500", "1500", "1000"],
            ]}
          />
          <Warning>Never arm a drone indoors unless you have prop guards and understand the risks. Always test with props removed first. Keep a kill switch (physical RC transmitter) as backup override.</Warning>
        </div>
      ),
    },
    {
      id: "3dprint",
      title: "3D Printing — K1C Build Guide",
      icon: Printer,
      content: (
        <div>
          <P>Your Creality K1C with Hyper PLA is excellent for all JARVIS-related mechanical parts. Below are optimized settings and printable assemblies for the RC car, drone frame accessories, and Pi enclosures.</P>

          <H3>Creality K1C — Hyper PLA profile</H3>
          <Table
            headers={["Setting", "Value", "Notes"]}
            rows={[
              ["Nozzle temperature", "230–235°C", "Higher end for better layer adhesion at speed"],
              ["Bed temperature", "60°C", "First layer; 55°C for subsequent layers if warping"],
              ["Print speed", "200–300 mm/s", "K1C excels here — Hyper PLA handles it well"],
              ["First layer speed", "50 mm/s", "Critical for adhesion — do not rush"],
              ["Cooling fan", "100% after layer 3", "Full cooling for strength and dimensional accuracy"],
              ["Layer height", "0.2mm standard / 0.15mm detail", "0.2mm for structural parts, 0.15mm for cosmetic"],
              ["Infill", "30–40% Gyroid or Cubic", "Gyroid for impact resistance, Cubic for compression"],
              ["Walls / Perimeters", "3–4 walls", "4 walls for mechanical parts that take load"],
              ["Top/Bottom layers", "5 layers", "Ensures solid surface on flat faces"],
              ["Retraction", "1.0–1.5mm @ 40 mm/s", "Direct drive K1C needs less retraction than Bowden"],
              ["Pressure advance", "0.04–0.06", "Tune with Creality Orca or PrusaSlicer calibration cube"],
              ["Part cooling", "Always on after bridging starts", "Hyper PLA bridges well with full cooling"],
              ["Bed surface", "PEI textured sheet (included)", "Slightly rough surface for best adhesion"],
            ]}
          />

          <H3>Hyper PLA properties</H3>
          <Ul items={[
            "Tensile strength: ~52 MPa — stronger than standard PLA",
            "Heat deflection: ~60°C — keep out of direct sun in summer",
            "Impact resistance: moderate — good for car bodies, acceptable for drone mounts",
            "Post-processing: sands well, acetone does NOT smooth it (that's ABS) — use heat gun for minor finishing",
            "Storage: keep in resealable bag with silica gel — PLA absorbs moisture and will string",
          ]} />

          <H3>Part 1 — Raspberry Pi 5 Enclosure</H3>
          <P>Print a compact case that fits onto your RC chassis using M3 bolts:</P>
          <Table
            headers={["Parameter", "Value"]}
            rows={[
              ["Layer height", "0.2mm"],
              ["Infill", "25% Cubic"],
              ["Walls", "3"],
              ["Supports", "None (design with snap clips or split horizontally)"],
              ["Orientation", "Base flat on bed, lid separate"],
              ["Material", "Hyper PLA — 230°C / 60°C bed"],
              ["Estimated print time", "~2.5 hours at 200 mm/s"],
            ]}
          />
          <P>Key dimensions for Pi 5: 85mm × 56mm PCB. Leave 3mm clearance on all sides. Include cutouts for: USB-C power, 2× USB-A, Ethernet, HDMI × 2, GPIO header (top or side), and camera flat cable slot.</P>

          <H3>Part 2 — Camera Mount (RC car / drone)</H3>
          <Table
            headers={["Parameter", "Value"]}
            rows={[
              ["Layer height", "0.15mm (better surface)"],
              ["Infill", "40% Gyroid"],
              ["Walls", "4"],
              ["Supports", "Yes — for arm overhangs > 45°"],
              ["Material", "Hyper PLA — 232°C for better layer bonding"],
              ["Tilt angle", "Print tilt mount at 30° for RC car, adjustable for drone"],
            ]}
          />
          <P>Pi Camera V3 module: 25mm × 24mm board. Mount using M2×5 self-tapping screws into printed pillars. Include vibration isolation by printing TPU bumpers if your slicer supports multi-material, or sandwich a foam pad.</P>

          <H3>Part 3 — L298N motor driver tray</H3>
          <Ul items={[
            "Print a flat tray with M3 standoff holes at 38mm × 43mm spacing (L298N board holes)",
            "Add side clips to snap onto the chassis rail or use M3 bolts through the chassis",
            "Print at 0.2mm / 3 walls / 30% infill — no structural load, just mounting",
            "Include a wire channel cutout on the bottom to route motor cables neatly",
          ]} />

          <H3>Part 4 — RC car body shell</H3>
          <Ul items={[
            "Print in two halves split along the centerline for bed fit",
            "0.2mm / 2 walls / 15% infill — body is aesthetic, not structural",
            "Sand with 220 grit then 400 grit for a smooth finish",
            "Prime with spray filler primer, then paint with any plastic-compatible spray paint",
            "Secure to chassis with 4× M3 button head bolts through body posts",
          ]} />

          <H3>Part 5 — Drone arm reinforcement sleeves (5-inch frame)</H3>
          <Ul items={[
            "Print carbon fiber reinforcement sleeve to slip over frame arms near motor mounts",
            "0.15mm / 4 walls / 60% infill — high stress area",
            "Hyper PLA is borderline for drone vibration — consider PETG or ASA if the K1C is set up for it",
            "Use thread-locking compound (Loctite Blue) on all motor mount screws",
          ]} />

          <H3>Bed adhesion tips for K1C</H3>
          <Ul items={[
            "Run the Z-offset calibration wizard every session — the K1C can drift slightly",
            "For large flat parts: apply a thin layer of Magigoo or standard glue stick to the PEI sheet",
            "First layer line width at 120% helps adhesion without brim",
            "If warping on larger parts: add a 3mm brim and remove with flush cutters after printing",
            "Print enclosure parts with the opening facing up to avoid supports inside",
          ]} />

          <H3>Where to find STL files</H3>
          <Ul items={[
            "Printables.com — search 'Raspberry Pi 5 case', 'RC car camera mount', 'L298N tray'",
            "Thingiverse.com — large library of Pi enclosures and chassis mounts",
            "GitHub — many open-source RC robot projects include full STL sets",
            "GrabCAD — parametric CAD files if you want to modify dimensions in FreeCAD or Fusion 360",
          ]} />

          <H3>JARVIS starter mount download</H3>
          <P>A printable OpenSCAD project is included at <Code>public/stl/k1c-pi-camera-mount.scad</Code>. Open it in OpenSCAD, render with F6, then export STL for the K1C.</P>
          <CodeBlock>{`open public/stl/k1c-pi-camera-mount.scad
# or in OpenSCAD: File -> Open
# then F6 -> Export -> Export as STL`}</CodeBlock>
          <Note>This starter mount is a compact Pi 5 tray with a camera arm. It is intentionally conservative and easy to print with Hyper PLA on the K1C.</Note>

          <H3>Recommended slicer</H3>
          <P>Use <strong>Creality Print 5</strong> (official, pre-tuned for K1C) or <strong>Orca Slicer</strong> (open-source, excellent calibration tools). Orca Slicer's built-in pressure advance calibration print is particularly useful for dialing in Hyper PLA at high speeds.</P>
        </div>
      ),
    },
    {
      id: "market",
      title: "Market Intelligence",
      icon: TrendingUp,
      content: (
        <div>
          <P>The Market Watch page provides read-only market intelligence. It fetches real-time stock quotes via Yahoo Finance (no API key required) and uses Gemma to generate analysis briefs. No trades are ever executed automatically.</P>

          <H3>Managing your watchlist</H3>
          <Ul items={[
            "Type a ticker symbol (e.g. NVDA, BTC-USD, GC=F for gold) into the ADD SYMBOL field and press +",
            "Click the × on any stock card to remove it from the watchlist",
            "The watchlist is stored in memory on the server — it resets when the API server restarts",
            "To persist the watchlist, set a default in the server code (stocks.ts, the watchlist array)",
          ]} />

          <H3>Stock quotes</H3>
          <Ul items={[
            "Quotes refresh automatically every 30 seconds",
            "Price, change, change%, volume, and 52-week range are shown per card",
            "The 52-week range bar shows where the current price sits between 52w low and 52w high",
            "Market state badge: REGULAR (green) = market open, PRE/POST = extended hours, CLOSED = market closed",
          ]} />

          <H3>Supported symbol types</H3>
          <Table
            headers={["Asset type", "Example symbols"]}
            rows={[
              ["US stocks", "AAPL, MSFT, TSLA, NVDA"],
              ["ETFs", "SPY, QQQ, VTI, ARKK"],
              ["Crypto (USD pairs)", "BTC-USD, ETH-USD, SOL-USD"],
              ["Forex", "EURUSD=X, GBPUSD=X"],
              ["Commodities (futures)", "GC=F (Gold), CL=F (Oil), SI=F (Silver)"],
              ["Indices", "^GSPC (S&P 500), ^DJI (Dow), ^IXIC (Nasdaq)"],
            ]}
          />

          <H3>Gemma market analysis</H3>
          <Ul items={[
            "The INTELLIGENCE panel on the right runs Gemma analysis on your current watchlist",
            "Paste geopolitical context, news headlines, or macroeconomic conditions into the context box",
            "Click RUN ANALYSIS — the response streams in real time from Ollama on the Pi",
            "Gemma provides momentum observations, risk flags, and sector trend notes",
            "This is informational only — Gemma will not recommend specific trades",
          ]} />

          <Warning>Market data may be delayed by 15–20 minutes for US equities via Yahoo Finance. Crypto and some international markets may have different delay windows. This tool is for research and awareness only. No trading decisions are executed automatically under any circumstances.</Warning>
        </div>
      ),
    },
    {
      id: "remote-access",
      title: "Remote Access Setup",
      icon: Wifi,
      content: (
        <div>
          <P>JARVIS is designed to be accessed from any device on your local network. For full feature access (microphone, camera), you need either HTTPS or a localhost connection.</P>

          <H3>LAN access (same Wi-Fi / Ethernet)</H3>
          <CodeBlock>{`# Find your Pi's IP address:
hostname -I

# Access from any device on the same network:
http://192.168.1.xxx/    (replace with your Pi IP)

# For mic/camera on Chrome from LAN, add the Pi IP as an insecure origin:
# Chrome settings → Privacy → Site Settings → Insecure origins treated as secure
# Add: http://192.168.1.xxx`}</CodeBlock>

          <H3>HTTPS with Caddy (recommended — enables mic/camera on all devices)</H3>
          <CodeBlock>{`# Install Caddy on Pi:
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update && sudo apt install caddy

# Create /etc/caddy/Caddyfile:
jarvis.local {
    tls internal          # self-signed cert, trusted on your network
    reverse_proxy localhost:80
}

sudo systemctl reload caddy

# On client devices, trust the Caddy local CA:
# Visit https://jarvis.local — accept the cert warning once`}</CodeBlock>

          <H3>mDNS hostname (access by name instead of IP)</H3>
          <CodeBlock>{`# Pi likely has avahi-daemon installed (check with systemctl status avahi-daemon)
# If not: sudo apt install avahi-daemon

# Your Pi will be reachable as:
http://raspberrypi.local/
# or if you renamed it:
http://yourpihostname.local/

# Rename Pi:
sudo hostnamectl set-hostname jarvis
sudo reboot`}</CodeBlock>

          <H3>Android access</H3>
          <Ul items={[
            "Open Chrome on Android and go to http://192.168.x.x/ (Pi LAN IP)",
            "For mic/camera: Chrome on Android respects the 'insecure origins' setting, or use HTTPS via Caddy above",
            "Add to home screen: Chrome menu → Add to Home Screen for a near-native app experience",
            "Samsung DeX users can run JARVIS in a browser window with keyboard/mouse support",
          ]} />

          <H3>Windows / Mac access</H3>
          <Ul items={[
            "Any modern browser works — Chrome and Edge give the best Web Speech API support",
            "Safari on Mac supports Web Speech but may have quirks with SSE streaming",
            "Firefox works for chat but has limited/no Web Speech API support",
          ]} />
        </div>
      ),
    },
    {
      id: "pi-setup",
      title: "Raspberry Pi 5 Setup",
      icon: Cpu,
      content: (
        <div>
          <H3>OS installation</H3>
          <CodeBlock>{`# Use Raspberry Pi Imager (download from raspberrypi.com/software)
# Choose: Raspberry Pi OS (64-bit) Lite or Desktop
# Before writing: click gear icon to:
#   - Set hostname (e.g. jarvis)
#   - Enable SSH
#   - Set Wi-Fi SSID and password
#   - Set username/password`}</CodeBlock>

          <H3>First boot — system update</H3>
          <CodeBlock>{`sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl build-essential`}</CodeBlock>

          <H3>Install Node.js 24</H3>
          <CodeBlock>{`curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt install -y nodejs
node --version  # should show v24.x.x`}</CodeBlock>

          <H3>Install pnpm</H3>
          <CodeBlock>{`npm install -g pnpm
pnpm --version`}</CodeBlock>

          <H3>Install Ollama + pull Gemma</H3>
          <CodeBlock>{`curl -fsSL https://ollama.com/install.sh | sh
ollama pull gemma3           # ~5GB download
ollama pull gemma3:2b        # smaller, faster — 2GB
ollama serve                 # starts on port 11434 (auto-starts on reboot)`}</CodeBlock>

          <H3>Clone and run JARVIS</H3>
          <CodeBlock>{`git clone https://github.com/your-repo/jarvis /home/pi/jarvis
cd /home/pi/jarvis
pnpm install

# Start API server (port 8080):
pnpm --filter @workspace/api-server run dev &

# Start frontend (port 5173):
pnpm --filter @workspace/jarvis run dev &`}</CodeBlock>

          <H3>Auto-start on boot (systemd)</H3>
          <CodeBlock>{`# /etc/systemd/system/jarvis-api.service
[Unit]
Description=JARVIS API Server
After=network.target ollama.service

[Service]
Type=simple
User=pi
WorkingDirectory=/home/pi/jarvis
ExecStart=/usr/bin/pnpm --filter @workspace/api-server run dev
Restart=always
RestartSec=5
Environment=OLLAMA_URL=http://localhost:11434
Environment=OLLAMA_DEFAULT_MODEL=gemma3
Environment=FILE_ROOT=/home/pi

[Install]
WantedBy=multi-user.target

---

# /etc/systemd/system/jarvis-web.service
[Unit]
Description=JARVIS Web Frontend
After=network.target

[Service]
Type=simple
User=pi
WorkingDirectory=/home/pi/jarvis
ExecStart=/usr/bin/pnpm --filter @workspace/jarvis run dev
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target

---

sudo systemctl daemon-reload
sudo systemctl enable jarvis-api jarvis-web
sudo systemctl start jarvis-api jarvis-web`}</CodeBlock>

          <H3>Enable Pi camera</H3>
          <CodeBlock>{`# For Pi Camera V2/V3 (CSI ribbon cable):
sudo raspi-config
# → Interface Options → Camera → Enable

# For USB webcam: plug in and it appears as /dev/video0 automatically

# Verify camera works:
libcamera-still -o test.jpg    # Pi camera
fswebcam test.jpg               # USB webcam (sudo apt install fswebcam)`}</CodeBlock>

          <H3>Enable GPIO for RC control</H3>
          <CodeBlock>{`# Install RPi.GPIO for Python scripts:
pip install RPi.GPIO requests

# Or use gpiozero (friendlier API):
pip install gpiozero

# Verify GPIO access:
python3 -c "import RPi.GPIO as GPIO; print('GPIO OK')"`}</CodeBlock>
        </div>
      ),
    },
    {
      id: "api-reference",
      title: "API Reference",
      icon: Terminal,
      content: (
        <div>
          <P>All API endpoints are prefixed with <Code>/api</Code> and served on port 8080 (proxied to <Code>/api</Code> by the frontend dev server in development).</P>

          <H3>JARVIS AI</H3>
          <Table
            headers={["Method", "Endpoint", "Description"]}
            rows={[
              ["GET", "/api/jarvis/status", "Ollama connection status, available models"],
              ["GET", "/api/jarvis/models", "List all pulled Ollama models with sizes"],
              ["POST", "/api/jarvis/chat", "Stream chat response (SSE) — body: {messages, model}"],
            ]}
          />

          <H3>System</H3>
          <Table
            headers={["Method", "Endpoint", "Description"]}
            rows={[
              ["GET", "/api/system/stats", "CPU, memory, disk, temperature, uptime, load average"],
            ]}
          />

          <H3>Files</H3>
          <Table
            headers={["Method", "Endpoint", "Description"]}
            rows={[
              ["GET", "/api/files/list?path=", "List directory contents (relative to FILE_ROOT)"],
              ["GET", "/api/files/download?path=", "Download / serve a file"],
              ["POST", "/api/files/upload?path=", "Upload file — multipart/form-data, field name: file"],
              ["DELETE", "/api/files/delete?path=", "Delete a file or empty directory"],
            ]}
          />

          <H3>RC Control</H3>
          <Table
            headers={["Method", "Endpoint", "Description"]}
            rows={[
              ["POST", "/api/rc/command", "Send command — body: {direction, speed, vehicleType}"],
              ["GET", "/api/rc/status", "Queue depth, last command, vehicleConnected (true if polled < 5s ago)"],
              ["GET", "/api/rc/queue", "Poll pending commands (vehicle script calls this)"],
              ["POST", "/api/rc/ack", "Clear processed commands from the queue"],
            ]}
          />

          <H3>Market Intelligence</H3>
          <Table
            headers={["Method", "Endpoint", "Description"]}
            rows={[
              ["GET", "/api/stocks/watchlist", "Get saved watchlist symbols"],
              ["PUT", "/api/stocks/watchlist", "Update watchlist — body: {symbols: string[]}"],
              ["GET", "/api/stocks/quotes?symbols=A,B,C", "Fetch real-time quotes for comma-separated symbols"],
              ["POST", "/api/stocks/analyze", "Stream Gemma market brief (SSE) — body: {symbols, context?}"],
            ]}
          />

          <H3>Direction values for /api/rc/command</H3>
          <P>Valid values for the <Code>direction</Code> field: <Code>forward</Code> <Code>backward</Code> <Code>left</Code> <Code>right</Code> <Code>up</Code> <Code>down</Code> <Code>rotate_left</Code> <Code>rotate_right</Code> <Code>stop</Code></P>
          <P>Speed range: 0–100 (integer). VehicleType: <Code>car</Code> or <Code>drone</Code>.</P>
        </div>
      ),
    },
    {
      id: "troubleshooting",
      title: "Troubleshooting",
      icon: Zap,
      content: (
        <div>
          <H3>OLLAMA: DISCONNECTED in header</H3>
          <Ul items={[
            "SSH into the Pi and run: systemctl status ollama",
            "If not running: sudo systemctl start ollama",
            "Check OLLAMA_URL env var matches where Ollama is actually listening (default: http://localhost:11434)",
            "Try: curl http://localhost:11434/api/tags — should return JSON list of models",
            "If no models: ollama pull gemma3",
          ]} />

          <H3>Camera shows SENSOR OFFLINE / ACCESS DENIED</H3>
          <Ul items={[
            "Browser blocked camera permissions — click the camera icon in the URL bar and allow",
            "Camera access requires HTTPS or localhost — on LAN via HTTP, enable insecure origins in Chrome flags",
            "Pi camera not enabled: run sudo raspi-config → Interface Options → Camera → Enable → Reboot",
            "USB webcam not detected: run ls /dev/video* — if nothing shows, replug or check dmesg",
          ]} />

          <H3>Microphone not working</H3>
          <Ul items={[
            "Same HTTPS/localhost requirement as camera",
            "Firefox does not support Web Speech API — use Chrome or Edge",
            "On Android: Chrome requires HTTPS for microphone access",
            "Test microphone: go to chrome://settings/content/microphone and verify permission",
          ]} />

          <H3>File server shows empty / access denied</H3>
          <Ul items={[
            "Check FILE_ROOT env var — must be a directory that exists and is readable by the API server process",
            "Default is $HOME of the user running the API server",
            "Path traversal protection will block any path outside FILE_ROOT",
            "Restart the API server after changing FILE_ROOT",
          ]} />

          <H3>RC vehicle shows OFFLINE</H3>
          <Ul items={[
            "Your vehicle polling script is not running — start it via SSH",
            "The script must call GET /api/rc/queue at least once every 5 seconds",
            "Check the API base URL in your vehicle script — should be http://localhost/api on the Pi",
            "Verify GPIO pins are not conflicting with other services (camera uses some GPIO lines on older Pis)",
          ]} />

          <H3>Stock quotes not loading</H3>
          <Ul items={[
            "Yahoo Finance requires internet access from the Pi — check Pi network connectivity",
            "Try: curl https://query1.finance.yahoo.com/v7/finance/quote?symbols=AAPL from the Pi",
            "Yahoo Finance occasionally blocks requests — wait 30 seconds and retry",
            "Crypto symbols must use the -USD suffix: BTC-USD not BTC",
          ]} />

          <H3>API server crashes on start</H3>
          <Ul items={[
            "Check logs: journalctl -u jarvis-api -n 50",
            "Most common cause: port 8080 already in use — run lsof -i :8080",
            "TypeScript build error: run pnpm --filter @workspace/api-server run typecheck from the project root",
          ]} />
        </div>
      ),
    },
  ];

  const activeItem = sections.find(s => s.id === activeSection) ?? sections[0]!;

  return (
    <div className="flex h-full bg-background text-foreground">
      <div className="w-56 shrink-0 border-r border-primary/20 flex flex-col bg-background/60 overflow-y-auto">
        <div className="p-4 border-b border-primary/20">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" />
            <span className="font-mono tracking-widest text-xs text-primary uppercase">Documentation</span>
          </div>
        </div>
        <nav className="flex-1 py-2">
          {sections.map((s) => {
            const isActive = s.id === activeSection;
            return (
              <button
                key={s.id}
                onClick={() => setActiveSection(s.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${isActive ? "bg-primary/10 text-primary border-l-2 border-primary" : "text-primary/50 hover:text-primary hover:bg-primary/5 border-l-2 border-transparent"}`}
              >
                <s.icon className="w-4 h-4 shrink-0" />
                <span className="font-mono tracking-wider text-xs uppercase">{s.title}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-8 max-w-4xl">
          <div className="flex items-center gap-3 mb-8 pb-4 border-b border-primary/20">
            <activeItem.icon className="w-6 h-6 text-primary" />
            <h1 className="font-mono tracking-widest text-lg text-primary uppercase">{activeItem.title}</h1>
          </div>
          {activeItem.content}
        </div>
      </div>
    </div>
  );
}
