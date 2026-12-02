import zipfile, re
src='outputs/ТЗ_ТЦР-31_ІТ-підтримка_університету.docx'
out='outputs/ТЗ_ТЦР-31_ІТ-підтримка_університету_чистовий.docx'
with zipfile.ZipFile(src) as z:
    files={n:z.read(n) for n in z.namelist()}
xml=files['word/document.xml'].decode('utf-8')
xml=xml.replace('Державний університет інформаційно-комунікаційних технологій','Державний університет інформаційно-комунікаційних технологій')
xml=xml.replace('Бондаренко Олег; Греца Микола','Бондаренко Олег Вікторович; Греца Микола Александрович')
xml=xml.replace('ТЦР-031','ТЦР-31')
xml=re.sub(r'(<w:t>ТЦР</w:t>.*?<w:t>)0(</w:t>.*?<w:t>31</w:t>)', r'\1\2', xml, count=1, flags=re.S)
xml=re.sub(r'<w:highlight[^>]*/>','',xml)
xml=re.sub(r'<w:color w:val="[A-Fa-f0-9]+"[^>]*/>','<w:color w:val="000000"/>',xml)
files['word/document.xml']=xml.encode('utf-8')
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
    for n,data in files.items(): z.writestr(n,data)
print(out)
