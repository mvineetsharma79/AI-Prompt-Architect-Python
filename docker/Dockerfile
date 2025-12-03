# Multi-stage build for production
# Stage 1: Builder
FROM python:3.9-slim as builder

WORKDIR /app

# Install build dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements first for better caching
COPY requirements.txt .
RUN pip install --user --no-cache-dir -r requirements.txt

# Stage 2: Runtime
FROM python:3.9-slim

# Create non-root user
RUN groupadd -r appuser && useradd -r -g appuser -s /bin/false appuser

WORKDIR /app

# Copy Python dependencies from builder
COPY --from=builder /root/.local /root/.local

# Copy application code
COPY ai_prompt_architect/ ./ai_prompt_architect/
COPY run.py .
COPY setup.py .

# Create necessary directories
RUN mkdir -p /app/data /app/logs /app/static /app/templates \
    && chown -R appuser:appuser /app

# Copy static and template files
COPY --chown=appuser:appuser ai_prompt_architect/static/ ./ai_prompt_architect/static/
COPY --chown=appuser:appuser ai_prompt_architect/templates/ ./ai_prompt_architect/templates/

# Set environment variables
ENV PATH=/root/.local/bin:$PATH
ENV PYTHONPATH=/app
ENV PYTHONUNBUFFERED=1
ENV FLASK_APP=ai_prompt_architect.app:create_app
ENV FLASK_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3030

# Expose port
EXPOSE 3030

# Switch to non-root user
USER appuser

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:3030/health || exit 1

# Run the application
CMD ["python", "run.py"]