# Control 1.22.163 dobrovolník
Základ živá 1.22.162. Registrace dobrovolníka: e-mail potvrzení přijetí i rozhodnutí; přepínač rozložení a spodní lišta jen po přihlášení (vyžaduje .shell/.main), tlačítka width:auto.
Testy cíleně 4/4 PASS; celá sada padá na chybějícím helper/control.py v ořezaném zdroji (stejně v 1.22.162 zdroji).
Nasazení: záloha DB+integrity, rollback 1.22.162, přepnout jen synthesis-control, health uvnitř i zvenku 1.22.163, ověřit /dobrovolnik-registrace bez lišty/přepínače.
