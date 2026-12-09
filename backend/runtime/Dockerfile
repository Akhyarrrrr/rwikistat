FROM rocker/shiny:4.5.2
USER root
COPY run.R /opt/rwikistat/run.R
COPY tunnel.py /opt/rwikistat/tunnel.py
RUN chmod 444 /opt/rwikistat/run.R /opt/rwikistat/tunnel.py && python3 --version && Rscript -e "stopifnot(requireNamespace('shiny', quietly=TRUE))"
USER shiny
WORKDIR /tmp
ENTRYPOINT ["Rscript", "--vanilla", "/opt/rwikistat/run.R"]
CMD ["text"]
