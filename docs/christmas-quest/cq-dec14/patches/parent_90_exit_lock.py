# 15. 12. 2026: a shared (locked) link keeps students inside the game. "Back to LSH" in the footer is
# hidden and, as a backstop, returns to the game's own start screen like the standalone build; the
# session notice (game open in another tab, storage problem) shows no catalogue link either.
def patch(s,once):
    s=once(s,"all('.locknote').forEach(n=>n.hidden=!locked);","all('.locknote').forEach(n=>n.hidden=!locked);$('exit').hidden=locked;",'exit hidden when locked')
    s=once(s,"$('exit').addEventListener('click',e=>{if(window.CQ_STANDALONE){","$('exit').addEventListener('click',e=>{if(window.CQ_STANDALONE||locked){",'exit stays in game when locked')
    s=once(s,"link.textContent=messages[lang].back;","link.textContent=messages[lang].back;link.hidden=new URLSearchParams(location.search).has('zamek');",'session notice link hidden when locked')
    return s
