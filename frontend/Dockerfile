FROM node:20-alpine

WORKDIR /app

# Copiem fișierele de dependențe
COPY package*.json ./

# Instalăm dependențele (acum că avem net, va merge!)
RUN npm install

# Copiem restul codului sursă
COPY . .

EXPOSE 5173

# Comanda de pornire a frontend-ului
CMD ["npm", "run", "dev"]