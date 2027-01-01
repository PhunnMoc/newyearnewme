package com.phunnmoc.newyearnewme.ui

import android.app.Activity
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.phunnmoc.newyearnewme.data.AppLocaleManager
import com.phunnmoc.newyearnewme.data.PlannerRepository
import com.phunnmoc.newyearnewme.ui.theme.ChronicleTheme
import com.phunnmoc.newyearnewme.ui.theme.LocalChroniclePalette
import com.phunnmoc.newyearnewme.widget.refreshAllChronicleWidgets
import kotlinx.coroutines.launch

@Composable
fun ChronicleAppRoot(
    repository: PlannerRepository,
    initialRoute: String,
) {
    val navController = rememberNavController()
    val state by repository.state.collectAsState()
    val authState by repository.authState.collectAsState()
    val scope = rememberCoroutineScope()
    val activityContext = LocalContext.current
    var currentLanguage by remember { mutableStateOf(AppLocaleManager.getLanguage(activityContext)) }

    LaunchedEffect(authState.uid, authState.isSignedIn) {
        if (authState.isSignedIn) {
            repository.initialize()
        }
    }

    LaunchedEffect(initialRoute, authState.isSignedIn) {
        if (authState.isSignedIn && initialRoute != "today") {
            navController.navigate(initialRoute) {
                popUpTo("today") { saveState = true }
                launchSingleTop = true
                restoreState = true
            }
        }
    }

    ChronicleTheme(isDark = state.isDarkTheme) {
        if (authState.isConfigured && !authState.isSignedIn) {
            LoginScreen(
                planYear = state.planYear,
                isDarkTheme = state.isDarkTheme,
                isSigningIn = authState.isSigningIn,
                error = authState.error,
                onToggleTheme = { scope.launch { repository.toggleDarkTheme() } },
                onSignInWithGoogle = {
                    scope.launch { repository.signInWithGoogle(activityContext) }
                },
            )
            return@ChronicleTheme
        }

        val palette = LocalChroniclePalette.current
        val currentBackStack by navController.currentBackStackEntryAsState()
        val currentRoute = currentBackStack?.destination?.route ?: "today"

        val navigateToTab: (String) -> Unit = { route ->
            navController.navigate(route) {
                popUpTo("today") { saveState = true }
                launchSingleTop = true
                restoreState = true
            }
        }

        Scaffold(
            containerColor = palette.background,
            bottomBar = {
                ChronicleBottomBar(
                    currentRoute = currentRoute,
                    onSelectRoute = navigateToTab,
                )
            },
        ) { innerPadding ->
            Box(
                modifier = Modifier
                    .statusBarsPadding()
                    .padding(innerPadding),
            ) {
                NavHost(navController = navController, startDestination = "today") {
                    composable("today") {
                        TodayScreen(
                            state = state,
                            onToggleStudiedToday = { scope.launch { repository.toggleStudiedToday() } },
                            onIncrementGym = {
                                scope.launch {
                                    repository.updateCurrentWeekHealth { it.copy(gymCount = it.gymCount + 1) }
                                }
                            },
                            onIncrementEatingOut = {
                                scope.launch {
                                    repository.updateCurrentWeekHealth { it.copy(eatingOutCount = it.eatingOutCount + 1) }
                                }
                            },
                            onSubmitBraindump = { text -> scope.launch { repository.submitBraindump(text) } },
                            onToggleSession = { id -> scope.launch { repository.toggleStudySessionCompleted(id) } },
                            onOpenHealth = { navController.navigate("health") },
                            onOpenStudy = { navigateToTab("study") },
                            onOpenSaving = { navigateToTab("saving") },
                            onOpenYear = { navigateToTab("home") },
                        )
                    }
                    composable("home") {
                        HomeScreen(
                            state = state,
                            onToggleGoalDone = { id -> scope.launch { repository.toggleGoalDone(id) } },
                            onAddQuickGoal = { title, m, cat -> scope.launch { repository.addQuickGoal(title, m, cat) } },
                            onToggleTheme = { scope.launch { repository.toggleDarkTheme() } },
                        )
                    }
                    composable("study") {
                        StudyScreen(
                            state = state,
                            onSubmitBraindump = { text -> scope.launch { repository.submitBraindump(text) } },
                            onToggleSession = { id -> scope.launch { repository.toggleStudySessionCompleted(id) } },
                            onCompleteReview = { id -> scope.launch { repository.completeReviewQueueCard(id) } },
                        )
                    }
                    composable("saving") {
                        SavingScreen(
                            state = state,
                            onUpdateLivingCost = { millions -> scope.launch { repository.updateLivingCost(millions) } },
                            onAddVariableEntry = { note, delta ->
                                scope.launch { repository.addVariableSavingEntry(note, delta) }
                            },
                            onToggleTheme = { scope.launch { repository.toggleDarkTheme() } },
                        )
                    }
                    composable("settings") {
                        SettingsScreen(
                            state = state,
                            userName = authState.userName,
                            userEmail = authState.userEmail,
                            isFirebaseConfigured = authState.isConfigured,
                            currentLanguage = currentLanguage,
                            onSelectLanguage = { selected ->
                                if (selected != currentLanguage) {
                                    currentLanguage = selected
                                    AppLocaleManager.setLanguage(activityContext, selected)
                                    scope.launch {
                                        refreshAllChronicleWidgets(activityContext.applicationContext)
                                        (activityContext as? Activity)?.recreate()
                                    }
                                }
                            },
                            onToggleTheme = { scope.launch { repository.toggleDarkTheme() } },
                            onSetDarkTheme = { dark -> scope.launch { repository.setDarkTheme(dark) } },
                            onSavePlanYear = { year -> scope.launch { repository.setPlanYear(year) } },
                            onToggleReminder = { key -> scope.launch { repository.toggleReminder(key) } },
                            onSyncNow = { scope.launch { repository.refreshFromRemote() } },
                            onSwitchAccount = {
                                scope.launch { repository.switchGoogleAccount(activityContext) }
                            },
                            onSignOut = { scope.launch { repository.signOut() } },
                        )
                    }
                    composable("health") {
                        HealthScreen(
                            state = state,
                            onUpdateCurrentWeek = { fn -> scope.launch { repository.updateCurrentWeekHealth(fn) } },
                            onBack = { navController.popBackStack() },
                        )
                    }
                }
            }
        }
    }
}
