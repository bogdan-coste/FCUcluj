⚽ FC U Cluj - AI Performance Analytics

A modern scouting and performance analysis platform for the FC Universitatea Cluj football team. This project leverages the power of Large Language Models (LLMs) to transform raw player statistics into detailed tactical reports, providing an interactive chat experience for managers and scouts.
🚀 Key Features

    AI Scout Consultant: Integrated with the Llama 3 model (via Ollama) to answer complex questions regarding player form and potential.

    Player Stats Engine: Automatically processes data points like goals, assists, minutes played, and overall match performance.

    Microservices Architecture: Independent services for Backend, Frontend, and AI, fully orchestrated using Docker.

    Persistent Storage: Reliable data management using PostgreSQL.

    Interactive UI: A sleek React-based dashboard for seamless data visualization and AI interaction.

🛠️ Tech Stack
Component	Technology
Backend	Java 21, Spring Boot 3, Spring AI
Frontend	React, Vite, Tailwind CSS
Database	PostgreSQL
AI Engine	Ollama (Llama 3 model)
Infrastructure	Docker, Docker Compose
📦 Quick Start

To spin up the entire ecosystem, ensure you have Docker installed and follow these steps:
1. Clone the repository
Bash

git clone https://github.com/BogdanRechinul2005/fcu-cluj-ai.git
cd fcu-cluj-ai

2. Launch containers
Bash

docker compose up -d

3. Initialize the AI "Brain"

The first time you run the project, you need to pull the Llama 3 model into the container:
Bash

docker exec -it ollama-ai ollama pull llama3

4. Access the Application

    Frontend: http://localhost:5173

    Backend API: http://localhost:8080

🤖 How the AI Chat Works

The system implements a simplified RAG (Retrieval-Augmented Generation) workflow:

    User Query: A scout asks for an analysis of a specific playerId.

    Data Retrieval: The Backend fetches raw statistical data from the PostgreSQL database.

    Context Injection: The statistics are injected into a specialized prompt and sent to the Llama 3 model.

    Insight Generation: The AI generates a natural language response, highlighting the player's strengths, weaknesses, and tactical fit.

🔧 DevOps & Troubleshooting

During development, we handled significant networking challenges, specifically:

    Port Mapping: Managing conflicts between local Postgres/Ollama instances and Docker containers (Ports 5433 and 11434).

    Volume Persistence: Mapping local directories to Docker volumes to ensure AI models don't need to be re-downloaded every time the container restarts.

    Service Orchestration: Ensuring the AI pull service only executes after the Ollama server is healthy.
