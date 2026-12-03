#!/bin/bash

# URL du backend
BASE_URL="http://localhost:5002"

# Compteur des tests
PASSED=0
FAILED=0

echo "================================"
echo "      ITNEXUS SMOKE TESTS"
echo "================================"
# Fonction pour tester une route
test_endpoint() {
    URL=$1
    EXPECTED=$2
    DESCRIPTION=$3

    RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" "$URL")

    if [ "$RESPONSE" -eq "$EXPECTED" ]; then
        echo "[PASS] $DESCRIPTION"
        PASSED=$((PASSED + 1))
    else
        echo "[FAIL] $DESCRIPTION - Expected: $EXPECTED, Got: $RESPONSE"
        FAILED=$((FAILED + 1))
    fi
}
# Tests des routes publiques
test_endpoint "$BASE_URL/" 200 "Backend principal"
test_endpoint "$BASE_URL/articles" 200 "Liste des articles"
test_endpoint "$BASE_URL/evenements" 200 "Liste des evenements"

# Tests des routes protegees et inexistantes
test_endpoint "$BASE_URL/auth/me" 401 "Acces refuse sans connexion"
test_endpoint "$BASE_URL/test-inexistant" 404 "Route inexistante"
# Afficher le resultat final
echo ""
echo "================================"
echo "          TEST SUMMARY"
echo "================================"

echo "Tests passed: $PASSED"
echo "Tests failed: $FAILED"

if [ "$FAILED" -eq 0 ]; then
    echo "RESULT: SUCCESS"
    exit 0
else
    echo "RESULT: FAILURE"
    exit 1
fi