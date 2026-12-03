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
                bat 'docker ps -a'
                bat 'docker logs itnexus-frontend-test'
                bat 'docker inspect itnexus-frontend-test --format="{{.State.Status}}"'
                bat 'docker exec itnexus-frontend-test nginx -t'
            }
        }
    }

    post {
        always {
            echo 'Fin du pipeline Jenkins'
        }
        success {
            echo 'Pipeline execute avec succes !'
        }
        failure {
            echo 'Erreur dans le pipeline !'
        }
    }
}
