local({
args <- commandArgs(trailingOnly=TRUE)
mode <- if (length(args)) args[[1]] else "text"
code <- paste(readLines(file("stdin"), warn=FALSE), collapse="\n")
options(shiny.host="0.0.0.0", shiny.port=3838, warn=1)
if (mode == "graph") {
  png("/tmp/result.png", width=1000, height=700)
}
if (mode == "auto") png("/tmp/result-%03d.png", width=1000, height=700)
tryCatch({
  user_environment <- new.env(parent=.GlobalEnv)
  expressions <- parse(text=code)
  for (expression in expressions) {
    result <- withVisible(eval(expression, envir=user_environment))
    if (result$visible) {
      print(result$value)
      if (mode == "auto" && (is.data.frame(result$value) || is.matrix(result$value))) {
        table <- as.data.frame(result$value)
        if (ncol(table) > 20 || nrow(table) > 200) cat("Tampilan tabel dibatasi 200 baris dan 20 kolom.\n")
        table <- head(table[,seq_len(min(ncol(table),20)),drop=FALSE],200)
        payload <- jsonlite::toJSON(list(title="Hasil R", columns=I(names(table)), rows=unname(lapply(seq_len(nrow(table)),function(row) unname(as.list(table[row,,drop=FALSE]))))), auto_unbox=TRUE, na="null", digits=15)
        cat("\nRWIKISTAT_TABLE:", base64enc::base64encode(charToRaw(payload)), "\n", sep="")
      }
    }
  }
  if (mode == "auto") {
    while (dev.cur() > 1) invisible(dev.off())
    for (image in list.files("/tmp", pattern="^result-[0-9]+[.]png$", full.names=TRUE)) {
      cat("\nRWIKISTAT_PNG:", base64enc::base64encode(image), "\n", sep="")
    }
  }
  if (mode == "graph") {
    dev.off()
    if (file.exists("/tmp/result.png")) {
      cat("\nRWIKISTAT_PNG:", base64enc::base64encode("/tmp/result.png"), "\n", sep="")
    } else stop("Kode tidak menghasilkan grafik atau aplikasi Shiny.")
  }
}, error=function(e) {
  cat(conditionMessage(e), "\n", file=stderr())
  quit(status=1)
})
})
