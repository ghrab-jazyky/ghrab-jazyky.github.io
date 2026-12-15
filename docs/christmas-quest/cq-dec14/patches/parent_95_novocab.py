# 15. 12. 2026: the "My Vocabulary" buttons are removed from play (students did not use them).
# The vocabulary view itself stays reachable for the teacher only by URL state; nothing links to it.
CSS='''button[data-go="vocab"],.investigation .stack>button[data-t="vocab"],#mxVocab,#esVocab,#phVocab{display:none!important}
@media (orientation:landscape) and (max-height:500px){
 #scene .investigation:not(:has(.stack>button:not([hidden],[data-t="vocab"]))) #isLandscapeHint:not(:empty){margin-inline-end:calc(-100% - 6px)!important;position:relative;z-index:1}
}
'''
def patch(s,once):
    return once(s,"\n</style><style id=\"cqSessionCss\">","\n"+CSS.strip()+"\n</style><style id=\"cqSessionCss\">",'no vocabulary buttons')
