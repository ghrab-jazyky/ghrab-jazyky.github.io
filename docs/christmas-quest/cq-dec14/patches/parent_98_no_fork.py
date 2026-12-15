# 15. 12. 2026: students do not know the English word "fork" (a place where the path splits).
REPL=[("That fits the clue! A new fork appears.","That fits the clue! The path splits again."),
      ("At this fork, identify {attribute}.","Here, find the trail with {attribute}."),
      ("Only the detail for this fork matters.","Only the detail for this trail matters."),
      ("Compare the feature of the trail that changes at this fork.","Compare the feature of the trail that changes at this point."),
      ("Compare only the attribute under investigation at this fork.","Compare only the attribute under investigation at this point.")]
def patch(s,once):
    for a,b in REPL: s=once(s,a,b,'no fork: '+a[:20])
    return s
