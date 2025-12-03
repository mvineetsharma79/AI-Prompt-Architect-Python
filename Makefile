.PHONY: help build run test clean docker-build docker-run docker-push k8s-deploy k8s-delete

# Colors for output
RED=\033[0;31m
GREEN=\033[0;32m
YELLOW=\033[1;33m
NC=\033[0m # No Color

help: ## Show this help message
	@echo 'Usage:'
	@echo '  ${YELLOW}make${NC} ${GREEN}<target>${NC}'
	@echo ''
	@echo 'Targets:'
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  ${GREEN}%-20s${NC} %s\n", $$1, $$2}'

# Development
install: ## Install dependencies
	@echo "${YELLOW}Installing dependencies...${NC}"
	pip install -r requirements.txt
	pip install -e .

install-dev: ## Install development dependencies
	@echo "${YELLOW}Installing development dependencies...${NC}"
	pip install -r requirements.txt
	pip install -e ".[dev]"

run: ## Run the application locally
	@echo "${YELLOW}Starting AI Prompt Architect...${NC}"
	python run.py

test: ## Run tests
	@echo "${YELLOW}Running tests...${NC}"
	pytest tests/ -v

test-notebooks: ## Test notebooks execution
	@echo "${YELLOW}Testing notebooks...${NC}"
	python -m pytest --nbval notebooks/

lint: ## Run linters
	@echo "${YELLOW}Running linters...${NC}"
	flake8 ai_prompt_architect/
	black --check ai_prompt_architect/
	mypy ai_prompt_architect/

format: ## Format code
	@echo "${YELLOW}Formatting code...${NC}"
	black ai_prompt_architect/
	isort ai_prompt_architect/

clean: ## Clean up build artifacts
	@echo "${YELLOW}Cleaning up...${NC}"
	rm -rf build/
	rm -rf dist/
	rm -rf *.egg-info
	rm -rf __pycache__/
	rm -rf .pytest_cache/
	rm -rf .coverage
	find . -type f -name "*.pyc" -delete
	find . -type d -name "__pycache__" -delete

# Docker
docker-build: ## Build Docker image
	@echo "${YELLOW}Building Docker image...${NC}"
	docker build -t ai-prompt-architect:latest -f docker/Dockerfile .

docker-build-dev: ## Build development Docker image
	@echo "${YELLOW}Building development Docker image...${NC}"
	docker build -t ai-prompt-architect:dev -f docker/Dockerfile.dev .

docker-run: ## Run Docker container
	@echo "${YELLOW}Running Docker container...${NC}"
	docker run -p 3030:3030 --name ai-prompt-architect ai-prompt-architect:latest

docker-run-dev: ## Run development Docker container
	@echo "${YELLOW}Running development Docker container...${NC}"
	docker run -p 3030:3030 -v $(PWD):/app --name ai-prompt-architect-dev ai-prompt-architect:dev

docker-stop: ## Stop Docker container
	@echo "${YELLOW}Stopping Docker container...${NC}"
	docker stop ai-prompt-architect || true
	docker rm ai-prompt-architect || true

docker-stop-dev: ## Stop development Docker container
	@echo "${YELLOW}Stopping development Docker container...${NC}"
	docker stop ai-prompt-architect-dev || true
	docker rm ai-prompt-architect-dev || true

docker-push: ## Push Docker image to registry
	@echo "${YELLOW}Pushing Docker image...${NC}"
	docker tag ai-prompt-architect:latest $(DOCKER_REGISTRY)/ai-prompt-architect:latest
	docker push $(DOCKER_REGISTRY)/ai-prompt-architect:latest

docker-compose-up: ## Start with Docker Compose
	@echo "${YELLOW}Starting with Docker Compose...${NC}"
	docker-compose -f docker/docker-compose.yml up -d

docker-compose-down: ## Stop Docker Compose
	@echo "${YELLOW}Stopping Docker Compose...${NC}"
	docker-compose -f docker/docker-compose.yml down

docker-compose-logs: ## View Docker Compose logs
	@echo "${YELLOW}Showing Docker Compose logs...${NC}"
	docker-compose -f docker/docker-compose.yml logs -f

# Kubernetes
k8s-deploy: ## Deploy to Kubernetes
	@echo "${YELLOW}Deploying to Kubernetes...${NC}"
	kubectl apply -f kubernetes/configmap.yaml
	kubectl apply -f kubernetes/secrets.yaml
	kubectl apply -f kubernetes/deployment.yaml
	kubectl apply -f kubernetes/service.yaml
	@echo "${GREEN}Deployment complete!${NC}"
	@echo "Run 'make k8s-status' to check status"

k8s-delete: ## Delete from Kubernetes
	@echo "${YELLOW}Deleting from Kubernetes...${NC}"
	kubectl delete -f kubernetes/service.yaml || true
	kubectl delete -f kubernetes/deployment.yaml || true
	kubectl delete -f kubernetes/secrets.yaml || true
	kubectl delete -f kubernetes/configmap.yaml || true

k8s-status: ## Check Kubernetes status
	@echo "${YELLOW}Kubernetes status:${NC}"
	@echo "Pods:"
	kubectl get pods -l app=ai-prompt-architect
	@echo ""
	@echo "Services:"
	kubectl get svc -l app=ai-prompt-architect
	@echo ""
	@echo "Deployments:"
	kubectl get deployments -l app=ai-prompt-architect

k8s-logs: ## View Kubernetes logs
	@echo "${YELLOW}Showing Kubernetes logs...${NC}"
	kubectl logs -l app=ai-prompt-architect --tail=50 -f

k8s-port-forward: ## Port forward to localhost
	@echo "${YELLOW}Port forwarding to localhost:3030...${NC}"
	kubectl port-forward service/ai-prompt-architect 3030:3030

# Database operations (if added later)
db-migrate: ## Run database migrations
	@echo "${YELLOW}Running database migrations...${NC}"
	# Add migration commands here

db-seed: ## Seed database with sample data
	@echo "${YELLOW}Seeding database...${NC}"
	# Add seed commands here

# Health checks
health-check: ## Check application health
	@echo "${YELLOW}Checking application health...${NC}"
	curl -f http://localhost:3030/health || echo "${RED}Health check failed${NC}"

# Development workflow
dev: install-dev run ## Install dev dependencies and run

dev-docker: docker-build-dev docker-run-dev ## Build and run development Docker

deploy: docker-build docker-push k8s-deploy ## Full deployment pipeline

# Monitoring
monitor: ## Monitor application metrics
	@echo "${YELLOW}Starting monitoring...${NC}"
	# Add monitoring commands here

# Backup
backup: ## Backup application data
	@echo "${YELLOW}Backing up data...${NC}"
	tar -czf backup-$(shell date +%Y%m%d-%H%M%S).tar.gz data/ state.json

# Update requirements
update-requirements: ## Update requirements.txt
	@echo "${YELLOW}Updating requirements...${NC}"
	pip freeze > requirements.txt