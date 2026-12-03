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
                bat 'set "PATH=C:/Users/dell/AppData/Local/Programs/DockerDesktop/resources/bin;%PATH%"'
                bat 'docker --version'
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
                echo 'Docker sera configure ici'
            }
        }

        stage('Smoke Test') {
            steps {
                echo 'Execution des tests du membre 4'
            }
        }

        stage('Archive Artifacts') {
            steps {
                archiveArtifacts artifacts: 'frontend/dist/**',
                    allowEmptyArchive: true
            }
        }
    }
}
