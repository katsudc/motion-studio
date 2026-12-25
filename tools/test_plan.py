from plan import route,plan
cases={'Nike Run Club onboarding':'UI','İstanbul için sporcu reklamı':'SPORT','Travis Scott edit dikey':'ARTIST SOCIAL','Nike ayakkabı reklamı':'SPORT PRODUCT','Spotify reels':'UI SOCIAL','Sadece sesleri düzelt':'SOUND','Bu nasıl olmuş':'QC','parfüm reklamı':'PRODUCT','kinetik tipografi':'TYPE','Netflix reklamı':'UI','whoosh azalt':'SOUND','Discord prompt yaz':'BRIEF','Nike ürün ve uygulama':'UI PRODUCT','konser klibi 9:16':'ARTIST SOCIAL','SaaS dashboard':'UI','Spotify için incele ve yap':'UI','Discord için motion graphic yap':'UI','Nike reklamı DNA müziği':'SPORT PRODUCT','review only':'QC','audio only':'SOUND'}
for text,expected in cases.items():assert route(text)==expected.split(),(text,route(text))
assert plan('Nike',1200,['180:225','222:250'])['ranges']==[[174,256]]
assert plan('x',20,['0:0','19:19'],2)['frames']==6
assert plan('x',20,['9:10'],2,True)['frames']==20
assert plan('audio only',20)['frames']==0
for text,interval in [('QC','20:22'),('audio only','1:2'),('x','6:2')]:
 try:plan(text,20,[interval])
 except ValueError:continue
 raise AssertionError(text)
print('PASS 20 routing + 7 scope/range checks')
