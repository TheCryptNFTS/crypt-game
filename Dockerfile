FROM node:24-bookworm-slim AS unpack
WORKDIR /build
COPY prepare.cjs ./
COPY assets/ ./assets/
RUN node prepare.cjs
FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4174 CRYPT_DATA=/data
COPY arena.cjs backup.cjs preflight.cjs ./
COPY --from=unpack /build/dist/ ./dist/
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 4174
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node","arena.cjs"]
