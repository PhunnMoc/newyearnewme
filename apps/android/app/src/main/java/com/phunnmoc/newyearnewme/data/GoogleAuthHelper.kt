package com.phunnmoc.newyearnewme.data

import android.content.Context
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.android.libraries.identity.googleid.GoogleIdTokenParsingException
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.GoogleAuthProvider
import com.phunnmoc.newyearnewme.R
import kotlinx.coroutines.tasks.await

/**
 * Handles Google Sign-In on Android via Jetpack Credential Manager + Firebase Auth.
 * Resolves `default_web_client_id` dynamically so local builds without `google-services.json`
 * continue to compile cleanly.
 */
object GoogleAuthHelper {

    suspend fun signIn(activityContext: Context, auth: FirebaseAuth): Result<Unit> {
        val webClientId = resolveWebClientId(activityContext)
            ?: return Result.failure(
                IllegalStateException(
                    activityContext.getString(R.string.auth_err_missing_client_id)
                )
            )

        val credentialManager = CredentialManager.create(activityContext)
        val googleIdOption = GetGoogleIdOption.Builder()
            .setFilterByAuthorizedAccounts(false)
            .setServerClientId(webClientId)
            .setAutoSelectEnabled(false)
            .build()

        val request = GetCredentialRequest.Builder()
            .addCredentialOption(googleIdOption)
            .build()

        return try {
            val result = credentialManager.getCredential(
                request = request,
                context = activityContext,
            )
            val credential = result.credential
            if (credential is CustomCredential &&
                credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
            ) {
                val googleIdTokenCredential = GoogleIdTokenCredential.createFrom(credential.data)
                val firebaseCredential =
                    GoogleAuthProvider.getCredential(googleIdTokenCredential.idToken, null)
                auth.signInWithCredential(firebaseCredential).await()
                Result.success(Unit)
            } else {
                Result.failure(
                    IllegalStateException(activityContext.getString(R.string.auth_err_invalid_token))
                )
            }
        } catch (_: GetCredentialCancellationException) {
            Result.failure(
                IllegalStateException(activityContext.getString(R.string.auth_err_cancelled))
            )
        } catch (_: NoCredentialException) {
            Result.failure(
                IllegalStateException(activityContext.getString(R.string.auth_err_no_credential))
            )
        } catch (e: GoogleIdTokenParsingException) {
            val detail = e.message ?: activityContext.getString(R.string.auth_err_unknown)
            Result.failure(
                IllegalStateException(activityContext.getString(R.string.auth_err_parse_token, detail))
            )
        } catch (e: GetCredentialException) {
            Result.failure(
                IllegalStateException(
                    e.errorMessage?.toString() ?: activityContext.getString(R.string.auth_err_generic)
                )
            )
        } catch (e: Exception) {
            Result.failure(
                IllegalStateException(e.message ?: activityContext.getString(R.string.auth_err_generic))
            )
        }
    }

    suspend fun clearCredentialState(context: Context) {
        runCatching {
            CredentialManager.create(context)
                .clearCredentialState(ClearCredentialStateRequest())
        }
    }

    private fun resolveWebClientId(context: Context): String? {
        val resId = context.resources.getIdentifier(
            "default_web_client_id",
            "string",
            context.packageName,
        )
        if (resId == 0) return null
        return runCatching { context.getString(resId) }
            .getOrNull()
            ?.takeIf { it.isNotBlank() }
    }
}
