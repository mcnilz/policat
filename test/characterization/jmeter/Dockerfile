ARG BROWSER
FROM justb4/jmeter:5.5@sha256:088ac52b759a198a5afa5ae13d0a6306e9f2017d71ad140ff57427f6930406f7 AS jmeter
FROM ${BROWSER}
RUN apk add --no-cache openjdk17-jre-headless
COPY --from=jmeter /opt/apache-jmeter-5.5 /opt/jmeter
ENV HEAP="-Xms64m -Xmx256m -XX:MaxMetaspaceSize=128m"
