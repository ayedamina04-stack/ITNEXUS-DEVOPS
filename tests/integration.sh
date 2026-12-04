
#!/usr/bin/env bash

set -e

echo "======================================"
echo " ITNEXUS - TESTS D'INTEGRATION"
echo "======================================"

# TEST 1 : Backend
echo ""
echo "[TEST 1] Verification du Backend..."

BACKEND_RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5002/)

if [ "$BACKEND_RESPONSE" = "200" ]; then
    echo "PASS : Backend accessible (HTTP 200)"
else
    echo "FAIL : Backend inaccessible (HTTP $BACKEND_RESPONSE)"
    exit 1
fi

# TEST 2 : Frontend
echo ""
echo "[TEST 2] Verification du Frontend..."

FRONTEND_RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8082/)

if [ "$FRONTEND_RESPONSE" = "200" ]; then
    echo "PASS : Frontend accessible (HTTP 200)"
else
    echo "FAIL : Frontend inaccessible (HTTP $FRONTEND_RESPONSE)"
    exit 1
fi

# TEST 3 : Nginx vers Backend
echo ""
echo "[TEST 3] Verification du proxy Nginx vers Backend..."

PROXY_RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8082/auth/me)

if [ "$PROXY_RESPONSE" = "401" ]; then
    echo "PASS : Nginx transmet la requete au Backend (HTTP 401 attendu)"
else
    echo "FAIL : Reponse inattendue du proxy (HTTP $PROXY_RESPONSE)"
    exit 1
fi

# TEST 4 : Backend vers MySQL
echo ""
echo "[TEST 4] Verification Backend -> MySQL..."

docker compose exec -T backend node -e '
const mysql = require("mysql2/promise");

(async () => {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    const [rows] = await connection.query("SELECT 1 AS result");
    await connection.end();

    if (rows[0].result !== 1) {
        throw new Error("Resultat SQL incorrect");
    }

    console.log("PASS : Connexion Backend -> MySQL reussie");
})().catch(error => {
    console.error("FAIL :", error.message);
    process.exit(1);
});
'

echo ""
echo "======================================"
echo " TOUS LES TESTS SONT REUSSIS"
echo "======================================"
