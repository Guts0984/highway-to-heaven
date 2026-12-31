FROM nginx:1.30-alpine
COPY infra/nginx/default.conf /etc/nginx/conf.d/default.conf
ARG VERSION
RUN echo "${VERSION:?}" > /usr/share/nginx/html/version
