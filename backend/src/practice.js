const { randomBytes } = require('node:crypto');
const { runCode, validateCode } = require('./compiler');
const { fail } = require('./validation');
const { asyncRoute, requireAuth } = require('./middleware');
const { normalizeInputs, practiceCode } = require('./practice-presets');

function validatePractice(body) {
  if (body.kind === 'code') return { code: validateCode(body.code) };
  const inputs=normalizeInputs(body.kind,body.inputs);
  return {kind:body.kind,inputs,...(body.kind==='descriptive'?{values:inputs.values}:{})};
}

function descriptiveCode(values) {
  return practiceCode('descriptive',{values});
}

async function gradeR({ code, checker, uid }) {
  validateCode(code);
  if (typeof checker !== 'string' || !checker.trim()) throw fail(503, 'Pemeriksa latihan belum tersedia.');
  const marker = `RWIKISTAT_CHECK_${randomBytes(16).toString('hex')}:`;
  const submission = `student <- new.env(parent=globalenv())
    eval(parse(text=${JSON.stringify(code)}), envir=student)
    saveRDS(as.list(student, all.names=TRUE), "/tmp/submission.rds")`;
  const source = `local({
    writeLines(${JSON.stringify(submission)}, "/tmp/submission.R")
    status <- system2(file.path(R.home("bin"), "Rscript"), c("--vanilla", "/tmp/submission.R"), stdout="/tmp/submission.log", stderr="/tmp/submission.log")
    if (status != 0 || !file.exists("/tmp/submission.rds")) {
      details <- readChar("/tmp/submission.log", min(file.info("/tmp/submission.log")$size, 8000), useBytes=TRUE)
      stop(paste("Kode R belum berhasil dijalankan.", details), call.=FALSE)
    }
    values <- readRDS("/tmp/submission.rds")
    if (!is.list(values)) stop("Hasil latihan bukan data yang valid.")
    values <- values[!vapply(values, function(value) is.function(value) || is.environment(value), logical(1))]
    student <- list2env(values, parent=globalenv())
    passed <- isTRUE(eval(parse(text=${JSON.stringify(checker)}), envir=student))
    cat(${JSON.stringify(marker)}, if(passed) "PASS" else "FAIL", "\\n", sep="")
  })`;
  try {
    const result = await runCode(source, uid, 'text');
    const passed = result.output.includes(`${marker}PASS`);
    return { passed, feedback: passed ? 'Hasil kode sesuai tujuan latihan.' : 'Hasil belum sesuai. Periksa data, rumus, dan nama variabel pada soal.' };
  } catch (e) {
    if (e.status !== 422) throw e;
    return { passed: false, feedback: `Kode belum dapat diperiksa: ${e.message.slice(0, 1500)}` };
  }
}

function registerPractice(app) {
  app.post('/api/practice/run', requireAuth, asyncRoute(async (req, res) => {
    const input = validatePractice(req.body);
    const code = input.code || practiceCode(input.kind,input.inputs);
    const result = await runCode(code, req.user.uid, 'auto');
    const base = `${req.protocol}://${req.get('host')}/runtime/${result.id}/`;
    res.json({
      console: result.output || '', tables: result.tables || [], code,
      plots: (result.images || []).map((_, i) => ({ url: `${base}plot-${i}.png` })),
      sessionId: result.id || null,
      ...(result.kind === 'shiny' ? { interactiveUrl: base } : {}),
    });
  }));
}

module.exports = { registerPractice, validatePractice, descriptiveCode, gradeR };
