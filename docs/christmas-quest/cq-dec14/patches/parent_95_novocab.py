# 15. 12. 2026: the "My Vocabulary" buttons are removed from play (students did not use them).
# The vocabulary view itself stays reachable for the teacher only by URL state; nothing links to it.
CSS='''button[data-go="vocab"],.investigation .stack>button[data-t="vocab"],#mxVocab,#esVocab,#phVocab{display:none!important}
@media (orientation:landscape) and (max-height:500px){
 /* Keep the grid exactly as before (WebKit sizes the rows from it): the button stays, invisible and inert. */
 #scene .investigation .stack>button[data-t="vocab"]{display:inline-block!important;visibility:hidden!important;pointer-events:none}
 #scene .investigation:not(:has(.stack>button:not([hidden],[data-t="vocab"]))) #isLandscapeHint:not(:empty){margin-inline-end:-100%!important;position:relative;z-index:1}
}
'''
def patch(s,once):
    return once(s,"\n</style><style id=\"cqSessionCss\">","\n"+CSS.strip()+"\n</style><style id=\"cqSessionCss\">",'no vocabulary buttons')
