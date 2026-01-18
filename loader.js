const express = require("express");
const app = express();

// ---------------- BLOQUEO GLOBAL ANTI-NAVEGADOR / ANTI-CORS ----------------
app.use((req, res, next) => {
    const h = req.headers;

    const browserHeaders = [
        "origin",
        "referer",
        "sec-fetch-site",
        "sec-fetch-mode",
        "sec-fetch-dest",
        "sec-ch-ua",
        "sec-ch-ua-platform",
        "sec-ch-ua-mobile"
    ];

    // Bloqueo por headers explícitos de navegador
    for (const header of browserHeaders) {
        if (h[header]) {
            return res.status(403).send(
                "Forbidden: Browser or CORS request detected"
            );
        }
    }

    // Bloqueo por preflight
    if (req.method === "OPTIONS") {
        return res.status(403).send("Forbidden");
    }

    // Bloqueo por Accept típico de navegador
    const accept = h["accept"] || "";
    if (
        accept.includes("text/html") ||
        accept.includes("application/xhtml+xml")
    ) {
        return res.status(403).send("Forbidden");
    }

    // Bloqueo por User-Agent web común
    const ua = (h["user-agent"] || "").toLowerCase();
    const browserSignatures = [
        "mozilla",
        "chrome",
        "safari",
        "firefox",
        "edge",
        "opera"
    ];

    if (browserSignatures.some(sig => ua.includes(sig))) {
        return res.status(403).send(
            "Forbidden: Web client detected"
        );
    }

    next();
});

// ---------------- ANILLO 1 ----------------
app.get("/main", (req, res) => {
    const luaPayload = `
print("--- ANILLO 1: VALIDADO ---")

math.randomseed(
    tick() * 100000 +
    game:GetService("Players").LocalPlayer.UserId
)

local function genHexToken(len)
    local t = {}
    for i = 1, len do
        t[i] = string.format("%x", math.random(0, 15))
    end
    return table.concat(t)
end

_G.StageToken = genHexToken(32)
print("Token hexadecimal generado:", _G.StageToken)
print("Procediendo al Anillo 2...")
`;

    res.type("text/plain").send(luaPayload);
});

// ---------------- ANILLO 2 ----------------
app.get("/ring2", (req, res) => {
    const token = req.query.token;
    if (!token) {
        return res.status(403).send("Unauthorized");
    }

    const luaPayload = `
local player = game:GetService("Players").LocalPlayer
if player and _G.StageToken then
    _G.AuthID = tostring(player.UserId)
    print("--- ANILLO 2: USUARIO VERIFICADO (" .. _G.AuthID .. ") ---")
else
    error("Fallo de verificación")
end
`;

    res.type("text/plain").send(luaPayload);
});

// ---------------- ANILLO 3 ----------------
app.get("/ring3", (req, res) => {
    const auth = req.query.auth;
    if (!auth) {
        return res.status(401).send("Unauthorized");
    }

    const luaPayload = `
print("--- ANILLO 3: ACCESO CONCEDIDO ---")

pcall(function()
    writefile("verify.txt", "Authorized_ID_${auth}")
end)

-- [SCRIPT FINAL]

print("Carga completa.")
`;

    res.type("text/plain").send(luaPayload);
});

// ---------------- SERVIDOR ----------------
const PORT = process.env.PORT || 5000;
app.listen(PORT, "0.0.0.0", () => {
    console.log("Server running on port", PORT);
});
