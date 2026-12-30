package com.phunnmoc.newyearnewme.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Savings
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.sp
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.phunnmoc.newyearnewme.data.PlannerRepository
import com.phunnmoc.newyearnewme.ui.theme.ChronicleColors
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ChronicleAppRoot(
    repository: PlannerRepository,
    initialRoute: String,
) {
    val navController = rememberNavController()
    val state by repository.state.collectAsState()
    val scope = rememberCoroutineScope()

    LaunchedEffect(Unit) {
        repository.initialize()
    }

    LaunchedEffect(initialRoute) {
        if (initialRoute != "home") {
            navController.navigate(initialRoute) {
                popUpTo("home") { saveState = true }
                launchSingleTop = true
                restoreState = true
            }
        }
    }

    val currentBackStack by navController.currentBackStackEntryAsState()
    val currentRoute = currentBackStack?.destination?.route ?: "home"

    Scaffold(
        containerColor = ChronicleColors.Background,
        topBar = {
            TopAppBar(
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = ChronicleColors.SurfaceLow,
                    titleContentColor = ChronicleColors.TextPrimary,
                ),
                title = {
                    Text(
                        text = if (repository.isFirebaseConfigured) "Chronicle" else "Chronicle · Preview",
                        fontSize = 18.sp,
                    )
                },
                actions = {
                    IconButton(onClick = { scope.launch { repository.refreshFromRemote() } }) {
                        Icon(
                            imageVector = Icons.Filled.Refresh,
                            contentDescription = "Đồng bộ & cập nhật Widgets",
                            tint = ChronicleColors.TextPrimary,
                        )
                    }
                },
            )
        },
        bottomBar = {
            NavigationBar(containerColor = ChronicleColors.SurfaceLow) {
                val tabs = listOf(
                    Triple("home", "12 Tháng", Icons.Filled.CalendarMonth),
                    Triple("study", "Học tập", Icons.Filled.Book),
                    Triple("health", "Sức khỏe", Icons.Filled.Favorite),
                    Triple("saving", "Tiết kiệm", Icons.Filled.Savings),
                )
                tabs.forEach { (route, label, icon) ->
                    NavigationBarItem(
                        selected = currentRoute == route,
                        onClick = {
                            navController.navigate(route) {
                                popUpTo("home") { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        icon = { Icon(icon, contentDescription = label) },
                        label = { Text(label, fontSize = 11.sp) },
                    )
                }
            }
        },
    ) { innerPadding ->
        Box(modifier = Modifier.padding(innerPadding)) {
            NavHost(navController = navController, startDestination = "home") {
                composable("home") {
                    HomeScreen(
                        state = state,
                        onToggleGoalDone = { id -> scope.launch { repository.toggleGoalDone(id) } },
                        onAddQuickGoal = { title, m, cat -> scope.launch { repository.addQuickGoal(title, m, cat) } },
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
                composable("health") {
                    HealthScreen(
                        state = state,
                        onUpdateCurrentWeek = { fn -> scope.launch { repository.updateCurrentWeekHealth(fn) } },
                    )
                }
                composable("saving") {
                    SavingScreen(
                        state = state,
                        onSaveMonthlySaving = { m, inc, fix, oth ->
                            scope.launch { repository.saveMonthlySaving(m, inc, fix, oth) }
                        },
                    )
                }
            }
        }
    }
}
