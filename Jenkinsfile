
pipeline {
    agent any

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
                echo 'Etape Docker a configurer avec les fichiers du projet'
            }
        }

        stage('Smoke Test') {
            steps {
                echo 'Smoke tests a configurer avec le script du membre 4'
            }
        }

        stage('Archive Artifacts') {
            steps {
                echo 'Archivage des fichiers de production'
                archiveArtifacts artifacts: 'frontend/dist/**',
                                 allowEmptyArchive: true
            }
        }
    }
}
