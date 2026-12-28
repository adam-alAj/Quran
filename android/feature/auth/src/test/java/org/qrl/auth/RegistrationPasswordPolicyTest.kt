package org.qrl.auth

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RegistrationPasswordPolicyTest {
    @Test
    fun acceptsApprovedPasswordSample() {
        assertTrue(RegistrationPasswordPolicy.isValid("Quran123!"))
    }

    @Test
    fun rejectsPasswordShorterThanEightCharacters() {
        assertFalse(RegistrationPasswordPolicy.isValid("Qura1!a"))
    }

    @Test
    fun rejectsPasswordWithoutUppercaseLetter() {
        assertFalse(RegistrationPasswordPolicy.isValid("quran123!"))
    }

    @Test
    fun rejectsPasswordWithoutLowercaseLetter() {
        assertFalse(RegistrationPasswordPolicy.isValid("QURAN123!"))
    }

    @Test
    fun rejectsPasswordWithoutDigit() {
        assertFalse(RegistrationPasswordPolicy.isValid("QuranWord!"))
    }

    @Test
    fun rejectsPasswordWithoutSpecialCharacter() {
        assertFalse(RegistrationPasswordPolicy.isValid("Quran1234"))
    }

    @Test
    fun rejectsMismatchedConfirmation() {
        assertFalse(RegistrationPasswordPolicy.confirmationMatches("Quran123!", "Quran123?"))
    }
}
