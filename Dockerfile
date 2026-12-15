FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node server.mjs ./
COPY --chown=node:node dist ./dist
RUN mkdir /app/data && chown node:node /app/data
USER node
ENV PORT=8080 PK_DATA_DIR=/app/data
VOLUME ["/app/data"]
EXPOSE 8080
CMD ["node", "server.mjs"]
