# 15. 12. 2026 (classroom feedback): touch screens drop "Alternative controls" (Iceland and Mexico);
# the zoom tip then names only the gesture. Mouse and keyboard users keep the controls and the
# full tip, since there the buttons are the way to zoom without a trackpad.
CSS='''@media (any-pointer:coarse),(orientation:landscape) and (max-height:500px){#accessAreas,#mxAccess{display:none!important}}
'''
def patch(s,once):
    s=once(s,"return gesture + ' ' + locale.cameraTipButtons + ' ' + locale.accessAreas + '.';",
           "return matchMedia('(any-pointer: coarse), (orientation: landscape) and (max-height: 500px)').matches ? gesture : gesture + ' ' + locale.cameraTipButtons + ' ' + locale.accessAreas + '.';",'touch tip without controls')
    return once(s,"\n</style><style id=\"cqSessionCss\">","\n"+CSS.strip()+"\n</style><style id=\"cqSessionCss\">",'no alternative controls on touch')
