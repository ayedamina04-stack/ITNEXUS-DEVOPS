
pipeline {
    agent any

    stages {
        stage('Checkout') {
            steps {
                echo 'Code source récupéré depuis GitHub'
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                dir('frontend') {
                    sh 'npm ci'
                }
            }
        }

        stage('Frontend Build') {
            steps {
                dir('frontend') {
                    sh 'npm run build'
                }
            }
        }

        stage('Docker Build') {
            steps {
                sh 'docker build -t itnexus-frontend ./frontend'
            }
        }

        stage('Docker Run') {
            steps {
                sh '''
                    docker rm -f itnexus-frontend-test || true
                    docker run -d --name itnexus-frontend-test \
                        -p 8081:80 itnexus-frontend
                '''
            }
        }

        stage('Frontend Test') {
            steps {
                sh 'curl -f http://localhost:8081/'
            }
        }
    }

    post {
        always {
            sh 'docker rm -f itnexus-frontend-test || true'
        }
        success {
            echo 'Frontend Pipeline termine avec succes!'
        }
        failure {
            echo 'Frontend Pipeline echoue!'
        }
    }
}
