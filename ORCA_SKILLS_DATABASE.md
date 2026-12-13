# 📚 BASE DE DATOS DE SKILLS Y PLUGINS DE ORCA
*Generado automáticamente — `orca skills installed` + `orca plugin list`*
*Fecha: 2026-12-10*

---

## 🎯 **RESUMEN EJECUTIVO**

| Tipo | Cantidad | Estado |
|------|----------|--------|
| **Skills instalados** | **108** | ✅ Listos para usar |
| **Plugins instalados** | **4** | ✅ Activos |
| **Catálogos de plugins** | **2** (Official + Community) | 🔍 Disponibles para instalar más |

---

## 🗂️ **SKILLS POR CATEGORÍA**

### 🎨 **DISEÑO, ARTE Y VIDEO**
| Skill | ID | Uso Principal |
|-------|-----|---------------|
| `after-effects` | 95908551542b6a5f | Expresiones, rigging, export, performance, project hygiene en AE |
| `algorithmic-art` | 2f872106fac7b117 | Arte generativo p5.js, flow fields, particle systems |
| `animation-principles` | 4cb71e87f11cda61 | Principios de animación: easing, timing, overshoot, bounce, stagger |
| `beat-sync-editing` | 07efb03bd39ef90b | Edición rítmica: cut to beat, match cuts, speed ramps, timelines |
| `brand-guidelines` | 6bdcd9c6e14eba9e | Colores/tipografía oficiales de Anthropic |
| `canvas-design` | 007397c708fceb8c | Posters, arte estático, diseño visual en PNG/PDF |
| `caption-animation` | 2a898c5f737322e9 | Subtítulos animados: karaoke, word-by-word, burn-in, SRT/VTT |
| `color-motion` | 31b791fce33d542a | Paletas, gradientes, OKLCH/Lab, color grading, gamma shift |
| `countdown-video` | bdce39036a09c06b | Timers frame-accurate, digit flip/roll, mm:ss o dd:hh:mm:ss |
| `frontend-design` | e55bfd6ed14170b4 | Dirección visual intencional, tipografía, no defaults |
| `hyperframes` | (built-in) | Video HTML→MP4: launch films, explainers, charts, maps, captions |
| `hyperframes-cli` | (built-in) | Scaffold, check, edit, preview, render, share HyperFrames |
| `hyperframes-registry` | (built-in) | ~450 bloques listos: transiciones, overlays, charts, 3D, shaders |
| `logo-animation` | (built-in) | Logo intros/stingers, SVG/Lottie, app splash, sound-sync |
| `lower-thirds` | (built-in) | Lower thirds animados, name/role, broadcast conventions |
| `motion-art-direction` | (built-in) | Motion language, tone, pacing, hierarchy, restraint |
| `motion-background` | 7ae68aff6e3c16de | Fondos animados: mesh gradients, GLSL shaders, particles |
| `remotion-to-hyperframes` | 84382853d43f76e8 | Portar Remotion/Motion Canvas/Lottie/Three.js/p5.js a HyperFrames |
| `remotion-video` | 25eec14178b9f843 | Video programático React: useCurrentFrame, interpolate, spring |
| `reverse-any-video` | 39b44264562c2841 | Reconstruir video como proyecto HyperFrames editable |
| `short-form-video` | 33696d72d0c91b20 | Reels/TikTok/Shorts: hooks, retention, loops, 9:16 safe areas |
| `shot-composition` | 9f03de26138a793f | Grids, safe areas, focal hierarchy, camera framing 2D/3D |
| `slideshow` | 530ddf4c987bf42a | Presentaciones live: fragment reveals, hotspots, speaker notes |
| `style-sampling` | 3338a7ee5bd189c2 | Nuevos episodios en estilos probados (Collage, Finance, 3D, True Crime) |
| `slack-gif-creator` | 3b107df09603137e | GIFs optimizados para Slack: constraints, validation |

### 🤖 **IA, MODELOS Y DESARROLLO**
| Skill | ID | Uso Principal |
|-------|-----|---------------|
| `academy-guide` | c12d0ef89dd60714 | Cursos/tutoriales Claude Academy (artifacts, projects, skills, MCP) |
| `agent-reach` | 7dd1a50ab69356b6 | YouTube, GitHub, X/Twitter, Reddit, Bilibili, LinkedIn, podcasts |
| `building-python-mcp-servers` | 99ee21b3185f7852 | Servidores MCP Python: FastMCP, tool design, testing, CLI wrapping |
| `ci-pipeline-synthesizer` | 8cea97f096bde6e7 | GitHub Actions CI/CD para npm, Python, Go, Rust |
| `concurrent-branches` | 47ffe84d35b612fe | Resolver conflictos multi-branch: hotspots, union-vs-recompute |
| `create-statusline` | abec32a8ad2fb083 | Statusline custom para Codex CLI |
| `diagnosing-superpowers` | ca183db7bf37aed8 | Debug sesiones superpowers: repeated work, ignored plans, cost |
| `discernment-nudge` | 4239ce8c85e52ae8 | Auto-crítica post-respuesta: 2-3 preguntas de verificación |
| `dispatching-parallel-agents` | 1e977b735c488c44 | 2+ tareas independientes sin shared state |
| `doc-coauthoring` | 2f6d07c0f606a308 | Workflow docs/proposals/specs: transfer context, iterate, verify |
| `executing-plans` | 485fbe6c7350bdfc | Ejecutar plan de implementación inline (sin subagent) |
| `finishing-a-development-branch` | 32314f631e3ea68d | Integrar trabajo completo: tests pass → merge strategy |
| `guarding-destructive-operations` | e2bdd448dff6dfd7 | Preconditions en ops destructivas: delete, overwrite, rewrite history |
| `openai-docs` | 82f04350da9e0c35 | API OpenAI, Codex/Work Q&A, troubleshooting |
| `orca-cli` | de3f504dabd332c3 | Worktrees, terminals, repos, browser embebido, handoffs |
| `orca-computer-use` | bb9695b93d5557a7 | GUI control apps nativas (Chrome, Edge, Safari) via accessibility |
| `orchestration` | 8ca17d664fbe5dd8 | Workers supervisados: task DAGs, ask/reply, decision gates |
| `ponytail` | 47cb5473c410be0a | Lazy senior dev: smallest change, one-read reply |
| `probing-edge-values` | 1b0f1cc974208575 | Test edge values en ffmpeg-skill (zero, negative, huge) |
| `probing-first-try-use` | 2f3161717791a78a | First-try usability de ffmpeg-skill tools |
| `receiving-code-review` | cd8cb074bd31247e | Recibir feedback: rigor técnico, no performative agreement |
| `requesting-code-review` | a183c4b746a0b0df | Solicitar review antes de merge |
| `review-agent` | 26473f2f8525b31c | Read-only defect-first review de code changes |
| `running-github-actions-efficiently` | 690890c3d5462261 | Optimizar Actions: OS multiplier, concurrency, caching |
| `shipping-across-surfaces` | bc32f9b813db8ebf | Landing change everywhere same fact stated |
| `shipping-build-artifacts` | 3b11c9397853995f | Build step como gate real: size checks, dist/ copy, verification |
| `skill-creator` | 98243b91760d7f6e | Crear/actualizar Codex skills con scope apropiado |
| `skill-inspector` | 264acf8dd8a22e90 | Revisar skills antes de instalar: SkillSpector + semantic review |
| `skill-installer` | 33f732c8fa998d6e | Instalar Codex skills desde lista curada o GitHub |
| `subagent-driven-development` | a1bc979ae0b4faae | Ejecutar planes con tareas independientes en sesión actual |
| `test-driven-development` | 452799d234c5a389 | TDD: test primero, implementación después |
| `theme-factory` | ce1d566d541a1f5e | Styling artifacts con 10 temas pre-set o custom on-the-fly |
| `using-git-worktrees` | a8cba802bf832a27 | Workspace aislado via git worktree nativo |
| `using-superpowers` | f20730a6ad8172ab | Iniciar conversación: find/use skills antes de CUALQUIER respuesta |
| `verification-before-completion` | ea58e1800f344cb3 | Verificar antes de claim "complete": evidence before assertions |
| `verifying-external-behavior` | faf68912a603703c | Probe third-party libs/APIs antes de depender de ellas |
| `web-artifacts-builder` | aab3810ef9510324 | Artifacts HTML complejos: React, Tailwind, shadcn/ui, state/routing |
| `webapp-testing` | 9e356d87b17f5da2 | Playwright: frontend testing, screenshots, browser logs |
| `writing-plans` | d1ec3f7c1defc379 | Plan multi-step desde spec antes de tocar código |

### 🐛 **BUG BOUNTY / RED TEAM / SECURITY**
| Skill | ID | Uso Principal |
|-------|-----|---------------|
| `apk-redteam-pipeline` | a079b4b95380aede | Android APK: acquisition, jadx, secrets, Frida, intent-injection |
| `bb-methodology` | 714f730b397602be | **START HERE** — 5-phase non-linear hunting + critical thinking |
| `bugcrowd-reporting` | e67ede348efe05fb | Bugcrowd tactics: VRT fallback, severity override, OOS rebuttals |
| `enterprise-vpn-attack` | 1c7686f1c039387c | SSL VPN: Cisco, Fortinet, Citrix, Palo Alto, Pulse, SonicWall, F5 |
| `evidence-hygiene` | e37b64f197ee8dae | PoC screenshots: cookie redaction, PII masking, HAR sanitization |
| `exploit-completion` | 34dad53de88211de | Drive exploit to proof: follow redirects, diff responses, change approach |
| `hunt-api-misconfig` | 955d61ff75def4f4 | Mass assignment, prototype pollution, HTTP verb tampering |
| `hunt-aspnet` | 2a7cdcba5308ddce | ASP.NET: ViewState, machineKey, trace.axd, SafeControl |
| `hunt-ato` | 06347be3697a411e | ATO taxonomy: 9 paths + chains (reset, email, OAuth, MFA, session, JWT) |
| `hunt-auth-bypass` | 92a5c7b07f7da29b | Auth bypass: SAML XSW, signature stripping, JWT alg-confusion |
| `hunt-brute-force` | af5ef95349262258 | Rate limiting: login, OTP, reset token, credential stuffing, IP bypass |
| `hunt-business-logic` | 6d57d63e989f72a3 | Biz logic: coupon race, negative qty, decimal overflow, PayPal trust |
| `hunt-cache-poison` | 9c74c46f9205b2a2 | Cache poisoning: X-Forwarded-Host, WCD, Cloudflare bypass |
| `hunt-captcha-bypass` | 431119e85f07a50a | 6 CAPTCHA bypass patterns: omitted field, replay, cross-endpoint |
| `hunt-clickjacking` | 09fce7cef8a235d3 | Clickjacking: frame-ancestors, prove frames in real browser |
| `hunt-cors` | 85a93e90499920b6 | CORS: origin reflection, null origin, subdomain regex, preflight |
| `hunt-csrf` | (listado) | CSRF moderno: SameSite Lax bypass, GraphQL GET, JSON text/plain |
| `hunt-deserialization` | (listado) | Java/PHP/Python/.NET/Ruby deserialization RCE |
| `hunt-dispatch` | (listado) | **ORQUESTADOR** — fingerprint → load platform skills |
| `hunt-dom` | (listado) | DOM Clobbering, PostMessage, Service Worker, CSS Injection |
| `hunt-exceptional-conditions` | (listado) | Malformed input → verbose errors / stack traces / internals leak |
| `hunt-fintech-graphql` | (listado) | FinTech GraphQL: money mutations, ledger IDOR, decimal abuse |
| `hunt-forgot-password` | (listado) | Password reset: enumeration, token exposure, replay, no binding |
| `hunt-graphql` | (listado) | GraphQL: IDOR node/GID, mutation IDOR, batching DoS, query cost |
| `hunt-grpc` | (listado) | gRPC: reflection, auth bypass, plaintext, proto leak, HTTP/2 Rapid Reset |
| `hunt-host-header` | (listado) | Host Header Injection: reset poisoning, cache poison, SSRF, OAuth |
| `hunt-html-injection` | (listado) | HTML injection: raw HTML render, phishing, UI manipulation |
| `hunt-http-smuggling` | (listado) | CL.TE, TE.CL, H2.CL, H2.TE — time-delay + cache poison chain |
| `hunt-idor` | (listado) | IDOR: 39 cited reports, BOLA patterns |
| `hunt-jwt-crypto` | (listado) | JWT crypto: alg:none, RS256→HS256 key confusion, kid/jku |
| `hunt-ldap` | (listado) | LDAP/XPath injection: auth bypass, blind exfil, AD enumeration |
| `hunt-mfa-bypass` | (listado) | MFA bypass: 7 patterns + cookie theft + password oracle chain |
| `hunt-misc` | (listado) | Misc vulnerabilities from public reports |
| `hunt-nodejs` | (listado) | Node.js: prototype pollution→RCE, trust proxy, child_process, SSTI |
| `hunt-nosqli` | (listado) | NoSQLi: MongoDB $where/$regex/$gt, CouchDB, Redis |
| `hunt-ntlm-info` | (listado) | NTLM Type-2: NetBIOS, DNS forest, computer name, AD timestamp |
| `hunt-oauth` | (listado) | OAuth: 22 cited reports |
| `hunt-open-redirect` | (listado) | Open redirect: param, JS, meta, header → OAuth token theft |
| `hunt-race-condition` | (listado) | Race: coupon double-redeem, gift card, MFA OTP, HTTP/2 single-packet |
| `hunt-rag-vector` | (listado) | RAG: corpus poisoning, cross-tenant IDOR, metadata leakage |
| `hunt-saml` | (listado) | SAML: XSW, comment injection, signature stripping, key confusion |
| `hunt-session` | (listado) | Session: fixation, invalidation, entropy, JWT, refresh token |
| `hunt-shadow-api` | (listado) | Shadow API: version inventory, OpenAPI diff, behavioral diff |
| `hunt-sharepoint` | (listado) | SharePoint: anon endpoints, ToolShell, SafeControl, NTLM |
| `hunt-spa-api` | (listado) | SPA API discovery from JS bundle → broken access control |
| `hunt-sqli` | (listado) | SQLi: 29 reports, modern ORM raw-fragment, GraphQL time-based |
| `hunt-ssti` | (listado) | SSTI: Jinja2, Twig, Freemarker, ERB, Spring, Velocity, Mako |
| `hunt-subdomain` | (listado) | Subdomain takeover: Azure DevOps, Zendesk, Vercel, Fastly, S3 |
| `hunt-tls-network` | (listado) | TLS/DNS: HSTS, ciphers, certs, SPF/DKIM/DMARC, AXFR, CAA |
| `hunt-websocket` | (listado) | WebSocket: CSWSH, Origin validation, socket.io namespace |
| `hunt-xss` | (listado) | XSS: 29 cited reports |
| `m365-entra-attack` | (listado) | M365/Entra: AADSTS, user enum, Smart Lockout, CA bypass, ROPC |
| `mid-engagement-ir-detection` | (listado) | Detect SOC patches/attacker activity DURING engagement |
| `redteam-mindset` | 572f52829437df06 | **START RED TEAM** — mindset corrections vs defensive WAPT |
| `redteam-report-template` | 0a95da73b03fa6d0 | Client-facing format: Subject/Obs/Desc/Impact/Rec/PoC |
| `regression-hunting` | dacc4991b42f7641 | Re-testing: cbh diff → new assets, endpoints, tech-stack drift |
| `triage-validation` | 4e0c3b7f4d47ab6b | **VALIDATE BEFORE REPORT** — 7-Question Gate, 4 gates, always-rejected |
| `vmware-vcenter-attack` | 6ec6b8f3dd7e76fc | vCenter: CVE chain 2021-2024, default creds, SSO, vmdir LDAP |
| `web3-audit` | b4d4d64583fbecf2 | Smart contracts: 10 DeFi classes, Foundry PoC, Immunefi examples |

### 📝 **DOCUMENTACIÓN Y REPORTES**
| Skill | ID | Uso Principal |
|-------|-----|---------------|
| `internal-comms` | (listado) | Status reports, leadership updates, newsletters, incident reports |
| `report-writing` | 21fab1d961bdba66 | Bug bounty reports: templates, CVSS 3.1, title/impact formulas |
| `writing-defect-reports` | c425e0215fe037a4 | Establish finding before publish, narrowest injection point |

### 📊 **DATOS Y ANÁLISIS**
| Skill | ID | Uso Principal |
|-------|-----|---------------|
| `pdf` | 3e6d6bc02170418b | PDF: extract text/tables, merge, split, rotate, watermark, OCR |
| `xlsx` | f15ac64abf25e3f2 | Spreadsheets: read/edit/fix .xlsx/.csv, formulas, charts, clean |
| `last30days` | (listado) | Research últimos 30 días: doctor broken sources |

### 🌐 **OSINT Y RECON**
| Skill | ID | Uso Principal |
|-------|-----|---------------|
| `osint-methodology` | 618b8ce0a3468941 | OSINT authorized: seed discovery, asset expansion, exposure analysis |
| `recon-scope-triage` | df4de72792323343 | **START RECON** — ASM output triage: ownership vs namespace collision |

---

## 🔌 **PLUGINS INSTALADOS (4)**

| Plugin | Versión | Tipo | Descripción |
|--------|---------|------|-------------|
| `stablyai.orca-github-vscode-theme` | 1.0.0 | `data, official` | Tema VS Code GitHub para Orca |
| `stablyai.orca-vscode-default-themes` | 1.0.0 | `data, official` | Temas VS Code default para Orca |
| `stablyai.orca-excalidraw` | 2.5.0 | `sandboxed-ui, official` | Excalidraw embebido: dibujos a mano, diagrams |
| `stablyai.orca-image-markup` | 2.0.1 | `sandboxed-ui, official` | Anotar imágenes: flechas, texto, formas, crop |

### 📦 **CATÁLOGOS DE PLUGINS DISPONIBLES**
| Catálogo | URL | Tipo |
|----------|-----|------|
| **Orca Official Plugins** | `https://github.com/stablyai/orca-plugins.git` | `official` |
| **Orca Community Plugins** | `https://github.com/stablyai/orca-community-plugins.git` | `community` |

> **Para instalar plugins:** `orca plugin install <plugin-id> --approve`
> **Ejemplos community relevantes:** `ccyet.muse-browser` (browser automation), `igorgsduarte.image-canvas` (draw on images), `sergei-popov.image-viewer` (TIFF/HEIC/PSD/RAW), `pharosdigital.file-browser` (Google Drive, S3, etc.)

---

## 🖥️ **CAPACIDADES NATIVAS DE ORCA (Sin skills/plugins)**

### **Browser Automation (`orca tab`)**
```bash
orca tab create --url https://example.com    # Nueva pestaña
orca goto --page <id> --url https://...      # Navegar
orca snapshot --page <id>                    # Accessibility tree + element refs (@e1, @e2...)
orca click --page <id> --element @e3         # Click element
orca fill --page <id> --element @e5 --value "text"
orca screenshot --page <id> --format png     # Captura PNG/JPEG
orca eval --page <id> --expression "JS"      # Ejecutar JS en página
orca tab profile create --name "perfil"      # Perfiles aislados (cookies/storage)
```

### **Computer Use (`orca computer`) — Windows**
```bash
orca computer list-apps                      # Apps disponibles
orca computer launch-app --bundle-id Chrome  # Lanzar app en background
orca computer list-windows                   # Ventanas visibles
orca computer screenshot                     # Captura ventana
orca computer click --element <ref>          # Click via accessibility
orca computer type-text --text "hello"       # Type en elemento enfocado
```
> **Apps objetivo:** Native Windows, Chrome/Edge/Safari externos, webviews
> **NO controla:** Browser embebido de Orca (`orca tab`)

### **Agentes Disponibles (19)**
`claude`, `codebuddy`, `openclaude`, `opencode`, `opencode2`, `pi`, `gemini`, `antigravity`, `cline`, `freebuff`, `kimi`, `openclaw`, `copilot`, `muse`, `devin`, `codex`, `cursor`, `grok`, `omp`, `dsh`

> **Vision/Image Gen:** Depende del **modelo/cuenta** configurada (`orca account add --agent <id> --model <vision-model>`), no del agente per se.

---

## 🎯 **QUICK REFERENCE: ¿QUÉ SKILL USAR CUÁNDO?**

| Situación | Skill(s) a Cargar |
|-----------|-------------------|
| **Iniciar conversación** | `using-superpowers` (siempre primero) |
| **Crear video/animación** | `hyperframes` → `remotion-video` / `after-effects` / `beat-sync-editing` / `short-form-video` |
| **Diseño visual/arte** | `canvas-design` / `frontend-design` / `color-motion` / `theme-factory` |
| **Bug bounty / Red team** | `bb-methodology` / `redteam-mindset` → `hunt-dispatch` auto-carga skills de plataforma |
| **Validar hallazgo antes de reportar** | `triage-validation` (7-Question Gate) |
| **Escribir reporte bug bounty** | `report-writing` + `bugcrowd-reporting` + `evidence-hygiene` |
| **OSINT / Recon** | `osint-methodology` → `recon-scope-triage` |
| **Documentar / Propuesta / Spec** | `doc-coauthoring` + `writing-plans` |
| **Code review (dar/recibir)** | `requesting-code-review` / `receiving-code-review` |
| **Implementar plan** | `executing-plans` / `subagent-driven-development` / `finishing-a-development-branch` |
| **Testing webapp local** | `webapp-testing` (Playwright) |
| **Video/audio editing local** | `ffmpeg-skill` |
| **PDF manipulation** | `pdf` |
| **Spreadsheets** | `xlsx` |
| **MCP server development** | `building-python-mcp-servers` |
| **Orquestar workers** | `orchestration` |
| **Git worktrees aislados** | `using-git-worktrees` |
| **Browser automation** | `orca-cli` (usa `orca tab` commands) |
| **GUI automation apps nativas** | `orca-computer-use` |
| **Excalidraw diagrams** | Plugin `orca-excalidraw` |
| **Image annotation** | Plugin `orca-image-markup` |

---

## 🔮 **VISIÓN / ANÁLISIS DE IMÁGENES — OPCIONES REALES**

### **Opción A: Local AI Models (Tu PC)**
Si tienes modelos locales instalados (Ollama, LM Studio, etc.):
```bash
# Ejemplo con Ollama + modelo vision (llava, bakllava, moondream, etc.)
ollama run llava "Describe esta imagen: /ruta/imagen.png"
```
> **Orca puede lanzar esto via `shell`** y capturar la salida.

### **Opción B: Orca Computer Use + Tu Browser**
```bash
# 1. Abres la imagen en TU Chrome/Edge
# 2. Orca computer captura screenshot de la ventana
# 3. Pasas la imagen a un modelo vision via shell/API
orca computer launch-app --bundle-id Chrome
orca computer list-windows
orca computer screenshot --window <id> --path imagen.png
```

### **Opción C: HeyGen / HyperFrames Media Use (Requiere cuenta/GPU)**
```bash
npx hyperframes auth login
npx hyperframes media-use generate --type image --intent "descripción"
```

### **Opción D: Plugin Community `ccyet.muse-browser`**
```bash
orca plugin install ccyet.muse-browser --approve
# Conecta a muse.ai con doble motor Chrome (auto / headless)
# Sidebar + video embebido + dispatch a Orca/MCP
```

### **Opción E: NO DISPONIBLE EN ORCA ACTUAL**
| Capacidad | Disponible | Alternativa |
|-----------|------------|-------------|
| Vision model integrado | ❌ | Opción A/B/C |
| Image generation (DALL-E/SD) | ❌ | HyperFrames media-use / local GPU |
| Browser automation genérico (Puppeteer/Playwright) | ❌ | `orca tab` (CDP nativo) / `ccyet.muse-browser` |
| MCP server vision | ❌ | Configurar MCP externo |

---

## 📋 **CÓMO USAR ESTA BASE DE DATOS**

### **En conversación, di:**
> *"Carga la skill `hyperframes` para hacer el video de lanzamiento"*
> *"Usa `bb-methodology` para empezar la caza de bug bounty"*
> *"Valida el hallazgo con `triage-validation` antes de reportar"*
> *"Haz el reporte con `report-writing` + `evidence-hygiene`"*

### **Yo (el agente) haré:**
1. `skill({id: "nombre-skill"})` → cargo instrucciones
2. Ejecuto según workflow del skill
3. Si necesito otro skill, lo cargo en cadena

---

## 🔄 **MANTENIMIENTO**

| Acción | Comando |
|--------|---------|
| Actualizar skills | `orca skills update` |
| Listar skills instalados | `orca skills installed` |
| Listar plugins | `orca plugin list` |
| Ver catálogos | `orca plugin catalog list` |
| Instalar plugin community | `orca plugin install <id> --approve` |
| Ver agentes disponibles | `orca agent installed` |
| Ver modelos por agente | `orca agent models --agent <id>` |

---

*Fin de base de datos — 108 skills, 4 plugins, 2 catálogos, capacidades nativas documentadas*