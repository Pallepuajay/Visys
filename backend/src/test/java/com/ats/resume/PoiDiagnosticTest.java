package com.ats.resume;

import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.junit.jupiter.api.Test;

public class PoiDiagnosticTest {
    @Test
    public void testDocx() throws Exception {
        try {
            XWPFDocument doc = new XWPFDocument();
            System.out.println("POI INIT SUCCESS");
        } catch (Throwable t) {
            System.err.println("POI FATAL ERROR: ");
            t.printStackTrace();
            throw t;
        }
    }
}
