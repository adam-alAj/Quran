package org.qrl.designsystem

import org.junit.Assert.assertEquals
import org.junit.Test

class BidiTextTest {
    @Test
    fun US_064_AC2_isolatesNumbersAndLatinFragments() {
        assertEquals("\u2068123\u2069", isolateBidi("123"))
        assertEquals("\u2068lesson-1\u2069", isolateBidi("lesson-1"))
    }

    @Test
    fun US_064_AC2_keepsSurroundingArabicTextIntact() {
        val text = "عدد الدروس: ${isolateBidi("12")}"
        assertEquals("عدد الدروس: \u206812\u2069", text)
    }
}
