import io
import tempfile
import unittest
from pathlib import Path

import pymupdf
from fastapi.testclient import TestClient

from app import main


class NewUnlockedPdfToolsTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        main.UPLOAD_DIR = str(self.root / "uploads")
        main.CONVERTED_DIR = str(self.root / "converted")
        main.UPLOADED_FILES.clear()
        self.client = TestClient(main.app, base_url="https://testserver")
        self.headers = {"X-Session-ID": "sess_unlocked_tools_1234567890"}

    def tearDown(self):
        self.client.close()
        self.temp.cleanup()

    def make_pdf_bytes(self, texts=("Uno", "Dos", "Tres")):
        with pymupdf.open() as doc:
            for t in texts:
                page = doc.new_page(width=400, height=600)
                page.insert_text(pymupdf.Point(50, 80), t, fontsize=14)
            return doc.tobytes()

    def upload_pdf(self, pdf_bytes=None, name="muestra.pdf"):
        payload = self.make_pdf_bytes() if pdf_bytes is None else pdf_bytes
        res = self.client.post(
            "/api/upload",
            headers=self.headers,
            files={"files": (name, payload, "application/pdf")},
        )
        self.assertEqual(res.status_code, 200, res.text)
        info = res.json()["files"][0]
        self.assertNotIn("error", info)
        return info["file_id"]

    def download_bytes(self, url):
        dl = self.client.get(url, headers=self.headers)
        self.assertEqual(dl.status_code, 200)
        return dl.content

    def test_rotate_and_reorder_endpoints(self):
        fid = self.upload_pdf()
        rot = self.client.post(
            "/api/pdf/rotate",
            headers=self.headers,
            json={"file_id": fid, "angle": 90, "page_range": "2"},
        )
        self.assertEqual(rot.status_code, 200, rot.text)
        with pymupdf.open(stream=self.download_bytes(rot.json()["download_url"]), filetype="pdf") as doc:
            self.assertEqual(doc[0].rotation, 0)
            self.assertEqual(doc[1].rotation, 90)
            self.assertEqual(doc[2].rotation, 0)

        reo = self.client.post(
            "/api/pdf/reorder",
            headers=self.headers,
            json={"file_id": fid, "page_order": "3, 1"},
        )
        self.assertEqual(reo.status_code, 200, reo.text)
        with pymupdf.open(stream=self.download_bytes(reo.json()["download_url"]), filetype="pdf") as doc:
            self.assertEqual(doc.page_count, 2)
            self.assertIn("Tres", doc[0].get_text())
            self.assertIn("Uno", doc[1].get_text())

        bad = self.client.post(
            "/api/pdf/reorder",
            headers=self.headers,
            json={"file_id": fid, "page_order": "99"},
        )
        self.assertEqual(bad.status_code, 400)

    def test_watermark_and_page_numbers_endpoints(self):
        fid = self.upload_pdf()
        wm = self.client.post(
            "/api/pdf/watermark",
            headers=self.headers,
            json={"file_id": fid, "text": "BORRADOR KIROKU", "position": "diagonal", "opacity": 0.3},
        )
        self.assertEqual(wm.status_code, 200, wm.text)
        with pymupdf.open(stream=self.download_bytes(wm.json()["download_url"]), filetype="pdf") as doc:
            self.assertIn("BORRADOR KIROKU", doc[0].get_text())

        nums = self.client.post(
            "/api/pdf/page-numbers",
            headers=self.headers,
            json={"file_id": fid, "position": "bottom-center", "label_format": "Página X de Y", "start_num": 1},
        )
        self.assertEqual(nums.status_code, 200, nums.text)
        with pymupdf.open(stream=self.download_bytes(nums.json()["download_url"]), filetype="pdf") as doc:
            self.assertIn("Página 1 de 3", doc[0].get_text())
            self.assertIn("Página 3 de 3", doc[2].get_text())

    def test_protect_and_unlock_roundtrip(self):
        fid = self.upload_pdf()
        prot = self.client.post(
            "/api/pdf/protect",
            headers=self.headers,
            json={"file_id": fid, "password": "ClaveSegura2026"},
        )
        self.assertEqual(prot.status_code, 200, prot.text)
        encrypted_bytes = self.download_bytes(prot.json()["download_url"])
        with pymupdf.open(stream=encrypted_bytes, filetype="pdf") as enc_doc:
            self.assertTrue(enc_doc.needs_pass)

        wrong = self.client.post(
            "/api/pdf/unlock",
            headers=self.headers,
            files={"file": ("protegido.pdf", encrypted_bytes, "application/pdf")},
            data={"password": "Incorrecta"},
        )
        self.assertEqual(wrong.status_code, 400)

        ok = self.client.post(
            "/api/pdf/unlock",
            headers=self.headers,
            files={"file": ("protegido.pdf", encrypted_bytes, "application/pdf")},
            data={"password": "ClaveSegura2026"},
        )
        self.assertEqual(ok.status_code, 200, ok.text)
        with pymupdf.open(stream=self.download_bytes(ok.json()["download_url"]), filetype="pdf") as clear_doc:
            self.assertFalse(clear_doc.needs_pass)
            self.assertIn("Uno", clear_doc[0].get_text())

    def test_crop_repair_and_compare_endpoints(self):
        fid = self.upload_pdf()
        cr = self.client.post(
            "/api/pdf/crop",
            headers=self.headers,
            json={"file_id": fid, "top_pct": 10, "bottom_pct": 10, "left_pct": 10, "right_pct": 10},
        )
        self.assertEqual(cr.status_code, 200, cr.text)
        with pymupdf.open(stream=self.download_bytes(cr.json()["download_url"]), filetype="pdf") as cropped:
            self.assertAlmostEqual(cropped[0].cropbox.width, 320.0, places=1)
            self.assertAlmostEqual(cropped[0].cropbox.height, 480.0, places=1)

        rep = self.client.post(
            "/api/pdf/repair",
            headers=self.headers,
            files={"file": ("limpio.pdf", self.make_pdf_bytes(("A", "B")), "application/pdf")},
        )
        self.assertEqual(rep.status_code, 200, rep.text)

        bad_rep = self.client.post(
            "/api/pdf/repair",
            headers=self.headers,
            files={"file": ("basura.pdf", b"not a pdf at all", "application/pdf")},
        )
        self.assertEqual(bad_rep.status_code, 400)

        cmp_res = self.client.post(
            "/api/pdf/compare",
            headers=self.headers,
            files={
                "file_a": ("v1.pdf", self.make_pdf_bytes(("Igual", "Antes")), "application/pdf"),
                "file_b": ("v2.pdf", self.make_pdf_bytes(("Igual", "Despues")), "application/pdf"),
            },
        )
        self.assertEqual(cmp_res.status_code, 200, cmp_res.text)
        stats = cmp_res.json()["stats"]
        self.assertEqual(stats["changed_pages"], [2])
        self.assertFalse(stats["identical"])
        report_txt = self.download_bytes(cmp_res.json()["download_url"]).decode("utf-8")
        self.assertIn("-Antes", report_txt)
        self.assertIn("+Despues", report_txt)


if __name__ == "__main__":
    unittest.main()
