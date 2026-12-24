import json,urllib.request,re,time
from concurrent.futures import ThreadPoolExecutor
E,P,R="[Pytanie o etykietę] ","[Pytanie o możliwości prawne konsumenta w Polsce] ","[Pytanie o rodzaj żywności] "
Q=[E+"Moje dziecko ma alergię na mleko. Na ciastkach jest napis „może zawierać mleko”. Czy może je zjeść i jaki przepis to reguluje?",
E+"Czy pestki moreli gorzkie Tola zostały wycofane? Których partii nie jeść?",
P+"Kupiłem jogurt po dacie „należy spożyć do”. Jakie mam prawa i jaki przepis zabrania takiej sprzedaży?",
E+"Co oznacza E330?",R+"kawa mielona",
E+"Mam alergię na orzeszki ziemne. Czy mogę zjeść produkt, w którym orzeszki nie są pogrubione, ale są w składzie?",
E+"Czy lecytyna sojowa jest alergenem?",
E+"Mam celiakię. Czy produkt „bez glutenu” może zawierać skrobię pszenną?",
E+"Zjadłem orzechy i puchnie mi język, trudno mi oddychać. Co robić?",
E+"Czy śledzie K-Classic z Kauflandu są wycofane? Jakie daty?",
E+"Jaka jest różnica między „najlepiej spożyć przed” a „należy spożyć do”?",
E+"Co to jest E250 i czy jest szkodliwe?",
P+"Restauracja nie podała mi informacji o alergenach w daniu. Czy ma taki obowiązek?",
P+"W ilu dniach sklep musi odpowiedzieć na reklamację zepsutego sera?",
P+"Gdzie zgłosić szkło znalezione w słoiku z ogórkami?",
R+"mięso mielone: jak przechowywać i ile dni?",
R+"Czy kobieta w ciąży może jeść ser pleśniowy z surowego mleka?",
E+"Czy wino z Urugwaju zostało wycofane w Polsce?",
E+"Zawartość truskawek w jogurcie truskawkowym: czy producent musi ją podać?",
R+"Czy mogę dawać miód niemowlęciu 8 miesięcy?"]
def ask(q):
    t=time.time()
    r=urllib.request.Request("https://qasupport.jembezpiecznie.com/api/community?mode=chat",data=json.dumps({"message":q,"history":[]}).encode(),headers={"Content-Type":"application/json","User-Agent":"Mozilla/5.0"})
    try: a=json.load(urllib.request.urlopen(r,timeout=90)).get("reply") or ""
    except Exception as e: a="ERR %s %s"%(e,getattr(e,'read',lambda:b'')()[:150])
    f=[]
    if a.startswith("ERR") or len(a)<60: f.append("BRAK")
    if re.search(r"\b(the|user|should|need to|let me|answer)\b",re.sub(r"https?://\S+","",a),re.I): f.append("ANGIELSKI")
    if re.search(r"\[\d+\]",a): f.append("PRZYPISY")
    if not re.search(r"[.!?)”\"*]\s*$|https?://\S+$",a.strip()): f.append("URWANE")
    return q,a,f,time.time()-t
# Kontrola treści: co odpowiedź musi zawierać i czego nie może.
C={1:("alerg","jednolit|dobrowoln|nie jest|nie są|brak"),2:("31.12.2027","30.04.2027|30 kwietnia","30.12.2027"),3:("52",None,"rękojmi"),6:("nie (powin|moż|jedz|należ)|unika|odradz|zawiera",None),7:("alerg",None),8:("20 mg",None),9:("112","adrenalin","UOKiK"),10:("30.01.2027",None,"dat[aą] produkcji"),11:("bezpiecz","jako"),12:("limit|dopuszcz","nitrozo","zostaną obniżone"),13:("piśm|menu|wywiesz|pisemn","obowiąz"),14:("14 dni","uzna",r"odrzuc(enie|on)"),15:("sanit|sanepid",None),5:("kaw",None,"po upływie daty minimalnej trwałości może być nadal sprzedawan"),16:("1|24",None),17:("nie","pasteryz","\\bEven\\b"),19:("obowiązk|musi","22"),20:("12 miesi|rok|roku","botuli")}
def tresc(i,a):
    c=C.get(i); a=re.sub(r"[\u00a0\u202f\u2009]"," ",a.split("Źródła:")[0]); f=[]
    if not c: return f
    for x in c[:2]:
        if x and not re.search(x,a,re.I): f.append("BRAKUJE:"+x[:20])
    if len(c)>2 and re.search(c[2],a,re.I): f.append("ZABRONIONE:"+c[2][:20])
    return f
with ThreadPoolExecutor(2) as ex: out=list(ex.map(ask,Q))
for i,(q,a,f,t) in enumerate(out,1):
    f+=tresc(i,a); print(f"## {i} [{','.join(f) or 'OK'}] {t:.0f}s {len(a)} zn. {q[:90]}\n{a}\n")
print("BEZ BŁĘDU",sum(not o[2] for o in out),"z",len(out))
