
pipeline {
    agent any

    stages {

        // 1. Récupérer le code depuis GitHub
        stage('Checkout') {
            steps {
                git branch: 'feature/backend-docker',
                    url: 'https://github.com/ayedamina04-stack/ITNEXUS-DEVOPS.git'
            }
        }

        // 2. Vérifier que Git et Docker sont disponibles
        stage('Setup') {
            steps {
                bat 'git --version'
                bat 'docker --version'
                bat 'docker info'
            }
        }

        // 3. Construire l'image Docker du Backend
        stage('Build') {
            steps {
                bat 'docker build -t itnexus-backend:dev ./backend'
            }
        }

        // 4. Démarrer MySQL et le Backend
        stage('Run') {
            steps {
                bat '''
                    docker rm -f itnexus-ci-backend 2>NUL || echo Backend container not present
                    docker rm -f itnexus-ci-mysql 2>NUL || echo MySQL container not present
                    docker network rm itnexus-ci-network 2>NUL || echo Network not present

                    docker network create itnexus-ci-network

                    docker run -d --name itnexus-ci-mysql --network itnexus-ci-network -e MYSQL_ROOT_PASSWORD=DevTestRoot123 -e MYSQL_DATABASE=itnexus_tn -e MYSQL_USER=itnexus_user -e MYSQL_PASSWORD=DevTestUser123 mysql:8.0

                    powershell -NoProfile -ExecutionPolicy Bypass -Command "$ready = $false; for ($i = 0; $i -lt 60; $i++) { docker exec itnexus-ci-mysql mysqladmin ping -h 127.0.0.1 -uroot -pDevTestRoot123 --silent; if ($LASTEXITCODE -eq 0) { $ready = $true; break }; Start-Sleep -Seconds 2 }; if (-not $ready) { Write-Error 'MySQL did not become ready'; exit 1 }"

                    docker run -d --name itnexus-ci-backend --network itnexus-ci-network -p 5002:5000 -e PORT=5000 -e CLIENT_URL=http://localhost:5173 -e JWT_SECRET=dev-test-secret -e DB_HOST=itnexus-ci-mysql -e DB_PORT=3306 -e DB_USER=itnexus_user -e DB_PASSWORD=DevTestUser123 -e DB_NAME=itnexus_tn -e DB_SYNC=true itnexus-backend:dev
                '''
            }
        }

        // 5. Vérifier que l'API répond correctement
        stage('Smoke Test') {
            steps {
                bat '''
                    powershell -NoProfile -ExecutionPolicy Bypass -Command "$ready = $false; for ($i = 0; $i -lt 30; $i++) { try { $response = Invoke-WebRequest -Uri 'http://localhost:5002/' -UseBasicParsing -TimeoutSec 3; if ($response.StatusCode -eq 200) { $ready = $true; break } } catch {}; Start-Sleep -Seconds 2 }; if (-not $ready) { Write-Error 'Backend API did not become ready'; exit 1 }; $body = (Invoke-WebRequest -Uri 'http://localhost:5002/' -UseBasicParsing -TimeoutSec 5).Content; Write-Output $body; if ($body -notmatch 'message.*index') { Write-Error 'Unexpected API response'; exit 1 }"
                '''
            }
        }

        // 6. Sauvegarder les logs comme Artifacts
        stage('Archive Artifacts') {
            when {
                always()
            }
            steps {
                bat '''
                    if not exist reports mkdir reports

                    docker logs itnexus-ci-backend > reports/backend.log 2>&1 || echo Backend logs unavailable

                    docker logs itnexus-ci-mysql > reports/mysql.log 2>&1 || echo MySQL logs unavailable
                '''

                archiveArtifacts artifacts: 'reports/*.log',
                    allowEmptyArchive: true
            }
        }
    }

    // Nettoyer les containers et le réseau après chaque exécution
    post {
        always {
            bat '''
                docker rm -f itnexus-ci-backend 2>NUL || echo Backend already removed
                docker rm -f itnexus-ci-mysql 2>NUL || echo MySQL already removed
                docker network rm itnexus-ci-network 2>NUL || echo Network already removed
            '''
        }
    }
}
