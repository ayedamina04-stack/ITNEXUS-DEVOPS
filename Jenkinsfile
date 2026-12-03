
pipeline {
    agent any

    stages {
        stage('Docker Build') {
            steps {
                echo 'Construction de l image Docker frontend'
                bat 'docker build -t itnexus-frontend ./frontend'
            }
        }

        stage('Docker Run') {
            steps {
                bat 'docker rm -f itnexus-frontend-test 2>NUL'
                bat 'docker run -d --name itnexus-frontend-test -p 8083:80 itnexus-frontend'
            }
        }

        stage('Frontend Test') {
            steps {
                bat '''
                    powershell -NoProfile -Command "Start-Sleep -Seconds 5; try { $r = Invoke-WebRequest -Uri http://localhost:8083/ -UseBasicParsing; if ($r.StatusCode -eq 200) { Write-Host 'Frontend accessible'; exit 0 } else { exit 1 } } catch { Write-Error $_; exit 1 }"
                '''
            }
        }
    }

    post {
        always {
            bat(returnStatus: true, script: 'docker rm -f itnexus-frontend-test')
        }
        success {
            echo 'Frontend Pipeline termine avec succes!'
        }
        failure {
            echo 'Frontend Pipeline echoue!'
        }
    }
}
