/* ===== Step 155 (plan step 1/20, new round): audit fixes – int64/uint64 types, blank-separated cell literals {1 2;3 4} ===== */
try{(function(){
addHelp(`cat:Integer types (step 155)\nint64/uint64|y = int64(x)|64-bit signed/unsigned integers with saturation (exact up to 2^53; larger values are rounded to double precision).|int64(2)^40\ncell literal|c = {1 2; 3 4}|Cell arrays accept blanks as separators like matrices, as well as commas.|size({1 2;3 4})`);
addNews('Step 155 – Audit fixes','New: int64 and uint64 (iconvert codes 8 and 18). Cell literals now accept blanks as separators ({1 2;3 4}, {[1 2] "a"}), so cell2mat({1 2;3 4}) works.');
})();}catch(e){console.error('step 155 failed',e);}

