from server.measurement.reference import ReferenceMeasurement

m = ReferenceMeasurement()
result = m.measure('tests/fixtures/test_book_20x15.jpg')
print(result)