
pipeline {
    agent any

    environment {
        DB_PASSWORD = credentials('db-password')
        JWT_SECRET = credentials('jwt-secret')
    }

    options {
        buildDiscarder(logRotator(
            numToKeepStr: '10',
            artifactNumToKeepStr: '5'
        ))
    }

    stages {
        stage('Checkout') {
            steps {
                echo 'Recuperation du projet ITNEXUS-DEVOPS'
                checkout scm
            }
        }

        stage('Setup') {
            steps {
                echo 'Verification de Node.js et npm'
                bat 'node --version'
                bat 'npm --version'
                bat 'set "PATH=C:/Users/dell/AppData/Local/Programs/DockerDesktop/resources/bin;%PATH%" && docker --version && docker ps'
            }
        }

        stage('Build') {
            steps {
                echo 'Installation des dependances backend'
                dir('backend') {
                    bat 'npm install'
                }

                echo 'Installation et build du frontend'
                dir('frontend') {
                    bat 'npm install'
                    bat 'npm run build'
                }
            }
        }

        stage('Quality Check') {
            steps {
                echo 'Verification de la qualite du code frontend'
                dir('frontend') {
                    bat 'npm run lint'
                }
            }
        }

        stage('Run') {
            steps {
                echo 'Demarrage des services Docker Compose'
                bat 'set "PATH=C:/Users/dell/AppData/Local/Programs/DockerDesktop/resources/bin;%PATH%" && docker-compose up -d --build'
            }
        }

        stage('Smoke Test') {
            steps {
                echo 'Execution des tests automatiques'
                bat '"C:\\Program Files\\Git\\usr\\bin\\bash.exe" -c "export BASE_URL=http://localhost:5002; source tests/smoke-test.sh"'
            }
        }

        stage('Archive Artifacts') {
            steps {
                archiveArtifacts artifacts: 'frontend/dist/**',
                    allowEmptyArchive: false
            }
        }
    }

    post {
        always {
            echo 'Fin du pipeline ITNEXUS-DEVOPS'
        }
    }
}
