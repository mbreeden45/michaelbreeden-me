import sys
from letters import *
J=[('scoreboard','SCOREBOARD','white',1500,77),('classifieds','CLASSIFIEDS','solid',1500,51),('letters','LETTERS','white',1300,57),('gearlist','GEAR LIST','white',1400,63),('setlist','SET LIST','threat',1400,23),('contents','CONTENTS','white',1400,41),('thework','THE WORK','white',1400,31),('michael','MICHAEL','threat',1500,5),('breeden','BREEDEN','threat',1500,12),('one','ONE','threat',800,3),('button','BUTTON','threat',1300,8),('slackbot','SLACKBOT','bubble',1300,6),('codex','CODEX','bubble',1000,9),('trivia','TRIVIA','threat',1300,4),('shows','SHOWS','white',1200,11),('demo','DEMO','white',900,2),('tapes','TAPES','white',1000,14),('ontheroad','ON THE ROAD','solid',1400,21),('needademo','NEED A DEMO','threat',1500,17)]
n=int(sys.argv[1]); 
for name,t,st,w,seed in J[n::3]:
    m=core(t,seed=seed,H=300,track=.17 if st in('threat','bubble') else .12)
    l,a=letter(m,st,H=300)
    if st in('solid','white'): a=a*(cv2.GaussianBlur(grow(m,30),(0,0),4)>.2)
    print(name,save(name,l,a,width=w))
