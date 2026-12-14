import os
# Pinch feedback: transforms stay batched per animation frame, but the zoom percentage updates immediately.
def patch(s,once):
    s=once(s,"panX=u-gesture.ax*zoom;panY=v-gesture.ay*zoom;queueCamera();e.preventDefault();return}",
             "panX=u-gesture.ax*zoom;panY=v-gesture.ay*zoom;queueCamera();setText('zoomStatus',Math.round(zoom*100)+'%');e.preventDefault();return}",'IS pinch status')
    s=once(s," bound();dirty=true;c.classList.toggle('mx-grab',zoom>1);\n}return}",
             " bound();dirty=true;c.classList.toggle('mx-grab',zoom>1);txt('mxZoom',Math.round(zoom*100)+'%');\n}return}",'MX pinch status')
    return s
