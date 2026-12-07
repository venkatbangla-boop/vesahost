from openpyxl import Workbook

for name, rev, formula, hidden in (
    ('correct-import.xlsx', 'R2', False, False),
    ('wrong-revision.xlsx', 'R1', False, False),
    ('formula-import.xlsx', 'R2', True, False),
    ('hidden-import.xlsx', 'R2', False, True),
):
    workbook = Workbook()
    sheet = workbook.active
    sheet.append(['PO', 'PRACTICE-01', 'Revision', rev, 'Practice only'])
    sheet.append(['Style', 'Colour', 'Size', 'Quantity', 'Unit FOB'])
    sheet.append(['Practice tee', 'Navy', 'M', '=15+15' if formula else 30, 2.35])
    sheet.append(['Practice tee', 'Navy', 'L', 30, 2.35])
    if hidden:
        workbook.create_sheet('Private').sheet_state = 'hidden'
    workbook.save(name)


ratio = Workbook()
sheet = ratio.active
sheet.append(['Style', 'Reference', 'Colour', 'Original Qty', 'Requested Extra', 'Final Qty', 'Size Ratio'])
sheet.append(['Practice tee', 'SYNTHETIC', 'Navy', 1200, 300, 1500, '2-4-4-2'])
sheet.append(['Total', None, None, 1200, 300, 1500])
ratio.save('ratio-only-import.xlsx')


for name, extra, proposed in (('mapped-ratio.xlsx', 300, 1500), ('indivisible-ratio.xlsx', 301, 1501)):
    workbook = Workbook()
    sheet = workbook.active
    sheet.append(['Ratio practice only'])
    sheet.append(['Style', 'Reference', 'Colour', 'Original Qty', 'Requested Extra', 'Final Qty', 'Size Ratio'])
    sheet.append(['Practice tee', 'SYNTHETIC', 'Navy', 1200, extra, proposed, '2-4-4-2'])
    sheet.append(['Total', None, None, 1200, extra, proposed])
    workbook.save(name)
